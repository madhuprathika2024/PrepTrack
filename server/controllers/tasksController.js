
const Task = require('../models/Task');

/** GET /api/tasks */
exports.getTasks = async (req, res, next) => {
  try {
    const filter = { userId: req.user._id };

    if (req.query.isCompleted !== undefined) {
      filter.isCompleted = req.query.isCompleted === 'true';
    }
    if (req.query.topic) filter.topic = req.query.topic;
    if (req.query.priority) filter.priority = req.query.priority;

    if (req.query.search) {
      const q = req.query.search.trim();
      filter.$or = [
        { title: { $regex: q, $options: 'i' } },
        { topic: { $regex: q, $options: 'i' } },
      ];
    }

    const tasks = await Task.find(filter)
      .sort({ isCompleted: 1, deadline: 1, createdAt: -1 });

    res.json({ success: true, count: tasks.length, data: tasks });
  } catch (err) {
    next(err);
  }
};

/** GET /api/tasks/stats */
exports.getTaskStats = async (req, res, next) => {
  try {
    const userFilter = { userId: req.user._id };

    const [total, completed, overdue, byTopic, byPriority] = await Promise.all([
      Task.countDocuments(userFilter),

      Task.countDocuments({ ...userFilter, isCompleted: true }),

      Task.countDocuments({
        ...userFilter,
        isCompleted: false,
        deadline: { $ne: null, $lt: new Date() },
      }),

      Task.aggregate([
        { $match: userFilter },
        {
          $group: {
            _id: '$topic',
            total: { $sum: 1 },
            completed: { $sum: { $cond: ['$isCompleted', 1, 0] } },
          },
        },
        { $sort: { total: -1 } },
      ]),

      Task.aggregate([
        { $match: userFilter },
        {
          $group: {
            _id: '$priority',
            total: { $sum: 1 },
            completed: { $sum: { $cond: ['$isCompleted', 1, 0] } },
          },
        },
      ]),
    ]);

    res.json({
      success: true,
      data: {
        total,
        completed,
        pending: total - completed,
        overdue,
        byTopic,
        byPriority,
      },
    });
  } catch (err) {
    next(err);
  }
};

/** POST /api/tasks */
exports.createTask = async (req, res, next) => {
  try {
    const payload = { ...req.body, userId: req.user._id };

    if (!payload.deadline) payload.deadline = null;
    if (payload.isCompleted) payload.completedAt = new Date();

    const task = await Task.create(payload);

    res.status(201).json({ success: true, data: task });
  } catch (err) {
    next(err);
  }
};

/** PUT /api/tasks/:id */
exports.updateTask = async (req, res, next) => {
  try {
    const payload = { ...req.body };
    delete payload.userId;

    if (payload.deadline === '') payload.deadline = null;

    if (payload.isCompleted === true) {
      payload.completedAt = new Date();
    } else if (payload.isCompleted === false) {
      payload.completedAt = null;
    }

    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      payload,
      { new: true, runValidators: true }
    );

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found',
      });
    }

    res.json({ success: true, data: task });
  } catch (err) {
    next(err);
  }
};

/** DELETE /api/tasks/:id */
exports.deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found',
      });
    }

    res.json({ success: true, message: 'Task deleted' });
  } catch (err) {
    next(err);
  }
};
