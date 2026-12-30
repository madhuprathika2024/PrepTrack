const mongoose = require('mongoose');

/**
 * Question — represents an interview preparation question.
 *
 * Fields:
 *  - subject   : Subject area (e.g. "DBMS", "OS", "OOP", "DSA")
 *  - question  : The interview question text
 *  - answer    : Your prepared answer or notes
 *  - tags      : Extra labels (e.g. ["amazon", "frequently-asked"])
 *  - isRevised : Have you reviewed and feel confident about this?
 */
const questionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    subject: {
      type: String,
      required: [true, 'Subject is required'],
      trim: true,
      maxlength: [100, 'Subject cannot exceed 100 characters'],
    },
    topic: {
      type: String,
      trim: true,
      default: 'General',
      maxlength: [100, 'Topic cannot exceed 100 characters'],
    },
    question: {
      type: String,
      required: [true, 'Question text is required'],
      trim: true,
      maxlength: [1000, 'Question cannot exceed 1000 characters'],
    },
    answer: {
      type: String,
      trim: true,
      default: '',
      maxlength: [5000, 'Answer cannot exceed 5000 characters'],
    },
    tags: {
      type: [String],
      default: [],
    },
    isRevised: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

questionSchema.index({ subject: 1, isRevised: 1 });

module.exports = mongoose.model('Question', questionSchema);
