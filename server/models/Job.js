const mongoose = require('mongoose');

/**
 * Job — represents a job or internship application.
 *
 * Fields:
 *  - company     : Company name
 *  - role        : Position applied for
 *  - jobLink     : Link to the job posting
 *  - appliedDate : When you applied
 *  - deadline    : Application or test deadline
 *  - status      : Current stage in the pipeline
 *  - notes       : Any notes about the company or process
 */
const jobSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    company: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
      maxlength: [150, 'Company name cannot exceed 150 characters'],
    },
    role: {
      type: String,
      required: [true, 'Role is required'],
      trim: true,
      maxlength: [150, 'Role cannot exceed 150 characters'],
    },
    jobLink: {
      type: String,
      trim: true,
      default: '',
    },
    appliedDate: {
      type: Date,
      default: Date.now,
    },
    deadline: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: {
        values: ['Wishlist', 'Applied', 'OA', 'Interview', 'Offered', 'Rejected'],
        message: 'Invalid status value',
      },
      default: 'Applied',
    },
    notes: {
      type: String,
      trim: true,
      default: '',
      maxlength: [2000, 'Notes cannot exceed 2000 characters'],
    },
    resumeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Resume',
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

jobSchema.index({ status: 1, appliedDate: -1 });

module.exports = mongoose.model('Job', jobSchema);
