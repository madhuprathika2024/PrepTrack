const mongoose = require('mongoose');

/**
 * Task — represents a study planner task.
 *
 * Fields:
 *  - title       : Task name (e.g. "Revise Binary Trees")
 *  - topic       : Subject area (e.g. "Data Structures")
 *  - description : Optional details
 *  - deadline    : When it should be done by
 *  - priority    : High | Medium | Low
 *  - isCompleted : Toggle for done/not-done
 *  - completedAt : When it was checked off
 */
const taskSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Task title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    topic: {
      type: String,
      trim: true,
      default: 'General',
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },
    deadline: {
      type: Date,
      default: null,
    },
    priority: {
      type: String,
      enum: {
        values: ['High', 'Medium', 'Low'],
        message: 'Priority must be High, Medium, or Low',
      },
      default: 'Medium',
    },
    isCompleted: {
      type: Boolean,
      default: false,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

taskSchema.index({ isCompleted: 1, deadline: 1 });

module.exports = mongoose.model('Task', taskSchema);
