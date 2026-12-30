
const fs = require('fs');
const path = require('path');
const Resume = require('../models/Resume');

exports.downloadResume = async (req, res) => {
  try {
    // Find the resume belonging to the logged-in user
    const resume = await Resume.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!resume) {
      return res.status(404).json({
        success: false,
        message: 'Resume not found',
      });
    }

    if (!resume.hasFile || !resume.fileUrl) {
      return res.status(404).json({
        success: false,
        message: 'No uploaded file found for this resume',
      });
    }

    // Only use the stored filename, never a user-supplied path
    const fileName = path.basename(resume.fileUrl);

    const uploadDir = path.join(
      __dirname,
      '..',
      'uploads',
      'resumes'
    );

    const filePath = path.join(uploadDir, fileName);

    // Check that the file exists
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        success: false,
        message: 'Resume file is missing from server storage',
      });
    }

    // Send the file as a download
    return res.download(
      filePath,
      resume.fileName || fileName
    );

  } catch (error) {
    console.error('Resume download error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to download resume',
    });
  }
};
