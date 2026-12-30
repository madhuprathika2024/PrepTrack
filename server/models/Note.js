const mongoose = require('mongoose');

/**
 * Note — represents a card on My Board (freeform notes workspace).
 *
 * Fields:
 *  - title   : Short title for the note card
 *  - content : Note body text
 *  - color   : Card accent color (for visual organization)
 *  - pinned  : Whether the note is pinned to the top
 */
const noteSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      trim: true,
      default: 'Untitled Note',
      maxlength: [150, 'Title cannot exceed 150 characters'],
    },
    content: {
      type: String,
      trim: true,
      default: '',
      maxlength: [5000, 'Content cannot exceed 5000 characters'],
    },
    color: {
      type: String,
      enum: {
        values: ['yellow', 'blue', 'green', 'pink', 'purple', 'orange', 'default'],
        message: 'Invalid color value',
      },
      default: 'default',
    },
    pinned: {
      type: Boolean,
      default: false,
    },
    order: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

noteSchema.index({ pinned: -1, order: 1, createdAt: -1 });

module.exports = mongoose.model('Note', noteSchema);
