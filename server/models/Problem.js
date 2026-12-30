const mongoose = require('mongoose');

/**
 * Problem — represents a DSA coding problem entry.
 *
 * Fields:
 *  - title       : Name of the problem (e.g. "Two Sum")
 *  - platform    : Where it's from (LeetCode, GFG, HackerRank, etc.)
 *  - topic       : Category (Arrays, Trees, DP, etc.)
 *  - difficulty  : Easy | Medium | Hard
 *  - status      : Unsolved | Solved | Revisit
 *  - link        : URL to the problem
 *  - notes       : Personal notes or observations
 *  - tags        : Extra labels (e.g. ["interview-favorite", "blind75"])
 *  - solvedAt    : When it was marked solved
 */
const problemSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Problem title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    platform: {
      type: String,
      required: [true, 'Platform is required'],
      trim: true,
      default: 'LeetCode',
    },
    topic: {
      type: String,
      required: [true, 'Topic is required'],
      trim: true,
    },
    difficulty: {
      type: String,
      enum: {
        values: ['Easy', 'Medium', 'Hard'],
        message: 'Difficulty must be Easy, Medium, or Hard',
      },
      required: [true, 'Difficulty is required'],
    },
    status: {
      type: String,
      enum: {
        values: ['Unsolved', 'Solved', 'Revisit'],
        message: 'Status must be Unsolved, Solved, or Revisit',
      },
      default: 'Unsolved',
    },
    link: {
      type: String,
      trim: true,
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      default: '',
      maxlength: [2000, 'Notes cannot exceed 2000 characters'],
    },
    tags: {
      type: [String],
      default: [],
    },
    solvedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true, // adds createdAt and updatedAt automatically
  }
);

// Index for fast filtering by topic, difficulty, status
problemSchema.index({ topic: 1, difficulty: 1, status: 1 });

module.exports = mongoose.model('Problem', problemSchema);
