
const Note = require('../models/Note');

/** GET /api/notes */
exports.getNotes = async (req, res, next) => {
  try {
    const filter = { userId: req.user._id };

    if (req.query.color) filter.color = req.query.color;

    if (req.query.search) {
      const q = req.query.search.trim();
      filter.$or = [
        { title: { $regex: q, $options: 'i' } },
        { content: { $regex: q, $options: 'i' } },
      ];
    }

    const notes = await Note.find(filter)
      .sort({ pinned: -1, order: 1, createdAt: -1 });

    res.json({ success: true, count: notes.length, data: notes });
  } catch (err) {
    next(err);
  }
};

/** POST /api/notes */
exports.createNote = async (req, res, next) => {
  try {
    const minOrderNote = await Note.findOne({
      userId: req.user._id,
    }).sort({ order: 1 }).select('order');

    const nextOrder = minOrderNote ? minOrderNote.order - 1 : 0;

    const note = await Note.create({
      ...req.body,
      userId: req.user._id,
      order: req.body.order !== undefined ? req.body.order : nextOrder,
    });

    res.status(201).json({ success: true, data: note });
  } catch (err) {
    next(err);
  }
};

/** PUT /api/notes/reorder */
exports.reorderNotes = async (req, res, next) => {
  try {
    const { orderedIds } = req.body;

    if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'orderedIds array is required',
      });
    }

    const ops = orderedIds.map((id, index) => ({
      updateOne: {
        filter: {
          _id: id,
          userId: req.user._id,
        },
        update: { $set: { order: index } },
      },
    }));

    await Note.bulkWrite(ops);

    const notes = await Note.find({
      userId: req.user._id,
    }).sort({ pinned: -1, order: 1, createdAt: -1 });

    res.json({ success: true, data: notes });
  } catch (err) {
    next(err);
  }
};

/** PUT /api/notes/:id */
exports.updateNote = async (req, res, next) => {
  try {
    const payload = { ...req.body };
    delete payload.userId;

    const note = await Note.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      payload,
      { new: true, runValidators: true }
    );

    if (!note) {
      return res.status(404).json({
        success: false,
        message: 'Note not found',
      });
    }

    res.json({ success: true, data: note });
  } catch (err) {
    next(err);
  }
};

/** DELETE /api/notes/:id */
exports.deleteNote = async (req, res, next) => {
  try {
    const note = await Note.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!note) {
      return res.status(404).json({
        success: false,
        message: 'Note not found',
      });
    }

    res.json({ success: true, message: 'Note deleted' });
  } catch (err) {
    next(err);
  }
};
