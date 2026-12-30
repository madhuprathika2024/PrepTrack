
const Question = require('../models/Question');

/** GET /api/questions */
exports.getQuestions = async (req, res, next) => {
  try {
    const filter = { userId: req.user._id };

    if (req.query.subject) filter.subject = req.query.subject;
    if (req.query.topic) filter.topic = req.query.topic;

    if (req.query.isRevised !== undefined) {
      filter.isRevised = req.query.isRevised === 'true';
    }

    if (req.query.search) {
      const q = req.query.search.trim();
      filter.$or = [
        { question: { $regex: q, $options: 'i' } },
        { answer: { $regex: q, $options: 'i' } },
        { subject: { $regex: q, $options: 'i' } },
        { topic: { $regex: q, $options: 'i' } },
      ];
    }

    const questions = await Question.find(filter)
      .sort({ subject: 1, topic: 1, createdAt: -1 });

    res.json({ success: true, count: questions.length, data: questions });
  } catch (err) {
    next(err);
  }
};

/** GET /api/questions/stats */
exports.getQuestionStats = async (req, res, next) => {
  try {
    const userFilter = { userId: req.user._id };

    const [total, revised, bySubject] = await Promise.all([
      Question.countDocuments(userFilter),

      Question.countDocuments({ ...userFilter, isRevised: true }),

      Question.aggregate([
        { $match: userFilter },
        {
          $group: {
            _id: '$subject',
            total: { $sum: 1 },
            revised: { $sum: { $cond: ['$isRevised', 1, 0] } },
          },
        },
        { $sort: { total: -1 } },
      ]),
    ]);

    res.json({
      success: true,
      data: { total, revised, pending: total - revised, bySubject },
    });
  } catch (err) {
    next(err);
  }
};

/** POST /api/questions */
exports.createQuestion = async (req, res, next) => {
  try {
    const question = await Question.create({
      ...req.body,
      userId: req.user._id,
    });

    res.status(201).json({ success: true, data: question });
  } catch (err) {
    next(err);
  }
};

/** PUT /api/questions/:id */
exports.updateQuestion = async (req, res, next) => {
  try {
    const payload = { ...req.body };
    delete payload.userId;

    const question = await Question.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      payload,
      { new: true, runValidators: true }
    );

    if (!question) {
      return res.status(404).json({
        success: false,
        message: 'Question not found',
      });
    }

    res.json({ success: true, data: question });
  } catch (err) {
    next(err);
  }
};

/** DELETE /api/questions/:id */
exports.deleteQuestion = async (req, res, next) => {
  try {
    const question = await Question.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!question) {
      return res.status(404).json({
        success: false,
        message: 'Question not found',
      });
    }

    res.json({ success: true, message: 'Question deleted' });
  } catch (err) {
    next(err);
  }
};
