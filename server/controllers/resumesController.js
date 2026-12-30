
const Resume = require('../models/Resume');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const uploadDir = path.join(__dirname, '../uploads/resumes');
const MAX_FILE_SIZE = 5 * 1024 * 1024;

const allowedTypes = {
  '.pdf': 'application/pdf',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};

// Validate file contents, not just the filename extension.
function validateFileSignature(buffer, extension) {
  if (extension === '.pdf') {
    return buffer.subarray(0, 5).toString() === '%PDF-';
  }

  if (extension === '.doc') {
    return buffer.subarray(0, 8).equals(
      Buffer.from('D0CF11E0A1B11AE1', 'hex')
    );
  }

  if (extension === '.docx') {
    return buffer.subarray(0, 2).toString() === 'PK';
  }

  return false;
}

// Save an uploaded resume and return its database metadata.
function saveUploadedResume({ fileData, fileName, mimeType }) {
  if (typeof fileData !== 'string' || typeof fileName !== 'string') {
    throw new Error('Invalid file upload data');
  }

  const extension = path.extname(fileName).toLowerCase();

  if (!Object.prototype.hasOwnProperty.call(allowedTypes, extension)) {
    throw new Error('Only PDF, DOC and DOCX files are allowed');
  }

  const expectedMime = allowedTypes[extension];

  if (mimeType && mimeType !== expectedMime) {
    throw new Error('File type does not match the selected extension');
  }

  // Support both raw Base64 and data URLs.
  const base64 = fileData.includes(',')
    ? fileData.substring(fileData.indexOf(',') + 1)
    : fileData;

  if (
    !base64 ||
    !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(base64)
  ) {
    throw new Error('Invalid Base64 file data');
  }

  const buffer = Buffer.from(base64, 'base64');

  if (buffer.length === 0 || buffer.length > MAX_FILE_SIZE) {
    throw new Error('Resume file must be between 1 byte and 5 MB');
  }

  if (!validateFileSignature(buffer, extension)) {
    throw new Error('File contents do not match the selected file type');
  }

  fs.mkdirSync(uploadDir, { recursive: true });

  const storedName = `${crypto.randomUUID()}${extension}`;
  const filePath = path.join(uploadDir, storedName);

  fs.writeFileSync(filePath, buffer);

  return {
    fileUrl: `/uploads/resumes/${storedName}`,
    fileName: path.basename(fileName),
    fileSize: buffer.length,
    mimeType: expectedMime,
    hasFile: true,
  };
}

// Delete only files stored inside our resume upload directory.
function removeStoredFile(fileUrl) {
  if (
    typeof fileUrl !== 'string' ||
    !fileUrl.startsWith('/uploads/resumes/')
  ) {
    return;
  }

  const storedName = path.basename(fileUrl);
  const filePath = path.join(uploadDir, storedName);

  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
}

/** GET /api/resumes */
exports.getResumes = async (req, res, next) => {
  try {
    const filter = { userId: req.user._id };

    if (req.query.targetRole) {
      filter.targetRole = {
        $regex: req.query.targetRole.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
        $options: 'i',
      };
    }

    const resumes = await Resume.find(filter)
      .sort({ uploadedAt: -1, createdAt: -1 });

    res.json({
      success: true,
      count: resumes.length,
      data: resumes,
    });
  } catch (err) {
    next(err);
  }
};

/** POST /api/resumes */
exports.createResume = async (req, res, next) => {
  let uploadedFile = null;

  try {
    const {
      label,
      version,
      fileUrl,
      targetRole,
      notes,
      fileData,
      fileName,
      mimeType,
    } = req.body;

    const payload = {
      label,
      version,
      fileUrl,
      targetRole,
      notes,
      userId: req.user._id,
    };

    if (fileData || fileName) {
      const fileMeta = saveUploadedResume({
        fileData,
        fileName,
        mimeType,
      });

      uploadedFile = fileMeta.fileUrl;
      Object.assign(payload, fileMeta);
    }

    const resume = await Resume.create(payload);

    res.status(201).json({
      success: true,
      data: resume,
    });
  } catch (err) {
    if (uploadedFile) removeStoredFile(uploadedFile);
    next(err);
  }
};

/** PUT /api/resumes/:id */
exports.updateResume = async (req, res, next) => {
  let uploadedFile = null;

  try {
    const existing = await Resume.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Resume not found',
      });
    }

    const {
      label,
      version,
      targetRole,
      notes,
      fileData,
      fileName,
      mimeType,
    } = req.body;

    const payload = {};

    if (label !== undefined) payload.label = label;
    if (version !== undefined) payload.version = version;
    if (targetRole !== undefined) payload.targetRole = targetRole;
    if (notes !== undefined) payload.notes = notes;

    if (fileData || fileName) {
      const fileMeta = saveUploadedResume({
        fileData,
        fileName,
        mimeType,
      });

      uploadedFile = fileMeta.fileUrl;
      Object.assign(payload, fileMeta);
      payload.uploadedAt = new Date();
    }

    const resume = await Resume.findOneAndUpdate(
      {
        _id: req.params.id,
        userId: req.user._id,
      },
      payload,
      {
        new: true,
        runValidators: true,
      }
    );

    // Delete the previous file only after the database update succeeds.
    if (uploadedFile && existing.fileUrl) {
      removeStoredFile(existing.fileUrl);
    }

    res.json({
      success: true,
      data: resume,
    });
  } catch (err) {
    if (uploadedFile) removeStoredFile(uploadedFile);
    next(err);
  }
};

/** DELETE /api/resumes/:id */
exports.deleteResume = async (req, res, next) => {
  try {
    const resume = await Resume.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!resume) {
      return res.status(404).json({
        success: false,
        message: 'Resume not found',
      });
    }

    removeStoredFile(resume.fileUrl);

    res.json({
      success: true,
      message: 'Resume deleted',
    });
  } catch (err) {
    next(err);
  }
};
