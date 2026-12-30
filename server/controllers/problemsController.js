
const Problem = require('../models/Problem');

// GET /api/problems
exports.getProblems = async (req, res, next) => {
  try {
    const filter = { userId: req.user._id };

    if (req.query.topic) filter.topic = req.query.topic;
    if (req.query.difficulty) filter.difficulty = req.query.difficulty;
    if (req.query.status) filter.status = req.query.status;
    if (req.query.platform) filter.platform = req.query.platform;

    if (req.query.search) {
      const q = req.query.search.trim();
      filter.$or = [
        { title: { $regex: q, $options: 'i' } },
        { topic: { $regex: q, $options: 'i' } },
        { platform: { $regex: q, $options: 'i' } },
      ];
    }

    const problems = await Problem.find(filter).sort({ createdAt: -1 });

    res.json({ success: true, count: problems.length, data: problems });
  } catch (err) {
    next(err);
  }
};

// GET /api/problems/stats
exports.getProblemStats = async (req, res, next) => {
  try {
    const userId = req.user._id;

    const [total, solved, revisit, byDifficulty, byTopic, byPlatform] =
      await Promise.all([
        Problem.countDocuments({ userId }),
        Problem.countDocuments({ userId, status: 'Solved' }),
        Problem.countDocuments({ userId, status: 'Revisit' }),

        Problem.aggregate([
          { $match: { userId } },
          {
            $group: {
              _id: '$difficulty',
              count: { $sum: 1 },
              solved: {
                $sum: { $cond: [{ $eq: ['$status', 'Solved'] }, 1, 0] },
              },
            },
          },
        ]),

        Problem.aggregate([
          { $match: { userId } },
          {
            $group: {
              _id: '$topic',
              count: { $sum: 1 },
              solved: {
                $sum: { $cond: [{ $eq: ['$status', 'Solved'] }, 1, 0] },
              },
            },
          },
          { $sort: { count: -1 } },
          { $limit: 10 },
        ]),

        Problem.aggregate([
          { $match: { userId } },
          {
            $group: {
              _id: '$platform',
              count: { $sum: 1 },
              solved: {
                $sum: { $cond: [{ $eq: ['$status', 'Solved'] }, 1, 0] },
              },
            },
          },
          { $sort: { count: -1 } },
        ]),
      ]);

    res.json({
      success: true,
      data: {
        total,
        solved,
        revisit,
        unsolved: total - solved - revisit,
        byDifficulty,
        byTopic,
        byPlatform,
      },
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/problems
exports.createProblem = async (req, res, next) => {
  try {
    const payload = {
      ...req.body,
      userId: req.user._id,
    };

    if (payload.status === 'Solved') {
      payload.solvedAt = new Date();
    }

    const problem = await Problem.create(payload);

    res.status(201).json({ success: true, data: problem });
  } catch (err) {
    next(err);
  }
};

// PUT /api/problems/:id
exports.updateProblem = async (req, res, next) => {
  try {
    const payload = { ...req.body };

    // Never allow changing ownership
    delete payload.userId;

    const existing = await Problem.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Problem not found',
      });
    }

    if (payload.status === 'Solved' && !existing.solvedAt) {
      payload.solvedAt = new Date();
    } else if (payload.status && payload.status !== 'Solved') {
      payload.solvedAt = null;
    }

    const problem = await Problem.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      payload,
      { new: true, runValidators: true }
    );

    res.json({ success: true, data: problem });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/problems/:id
exports.deleteProblem = async (req, res, next) => {
  try {
    const problem = await Problem.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!problem) {
      return res.status(404).json({
        success: false,
        message: 'Problem not found',
      });
    }

    res.json({ success: true, message: 'Problem deleted' });
  } catch (err) {
    next(err);
  }
};
