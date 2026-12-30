const mongoose = require('mongoose');

/**
 * Resume — represents a resume version entry.
 * We store metadata only (no file uploads in this version).
 * Users can paste a link to Google Drive / Overleaf / hosted PDF.
 *
 * Fields:
 *  - label      : Descriptive name (e.g. "SDE Internship v2")
 *  - version    : Version number (e.g. "v2.1")
 *  - fileUrl    : Link to the resume (Drive, PDF, etc.)
 *  - targetRole : The role this resume is tailored for
 *  - notes      : What changed in this version
 *  - uploadedAt : When this version was added
 */
const resumeSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    label: {
      type: String,
      required: [true, 'Resume label is required'],
      trim: true,
      maxlength: [150, 'Label cannot exceed 150 characters'],
    },
    version: {
      type: String,
      trim: true,
      default: 'v1.0',
      maxlength: [20, 'Version tag cannot exceed 20 characters'],
    },
    fileUrl: {
      type: String,
      trim: true,
      default: '',
    },
    fileName: {
      type: String,
      trim: true,
      default: '',
    },
    fileSize: {
      type: Number,
      default: 0,
    },
    mimeType: {
      type: String,
      trim: true,
      default: '',
    },
    hasFile: {
      type: Boolean,
      default: false,
    },
    fileContent: {
      type: Buffer,
      select: false,
    },
    targetRole: {
      type: String,
      trim: true,
      default: '',
      maxlength: [150, 'Target role cannot exceed 150 characters'],
    },
    notes: {
      type: String,
      trim: true,
      default: '',
      maxlength: [1000, 'Notes cannot exceed 1000 characters'],
    },
    uploadedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Resume', resumeSchema);
