
const Problem = require('../models/Problem');
const Job = require('../models/Job');
const Task = require('../models/Task');
const Question = require('../models/Question');
const Note = require('../models/Note');
const Resume = require('../models/Resume');

exports.getOverview = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const userFilter = { userId };

    const now = new Date();
    const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    const [
      problemsTotal,
      problemsSolved,
      problemsRevisit,
      problemsByDifficulty,
      problemsByTopic,
      problemsByPlatform,
      jobsTotal,
      jobsByStatus,
      upcomingJobDeadlines,
      tasksTotal,
      tasksCompleted,
      tasksOverdue,
      tasksByTopic,
      tasksByPriority,
      upcomingTasks,
      questionsTotal,
      questionsRevised,
      questionsBySubject,
      notesCount,
      resumesCount,
      recentProblems,
      recentJobs,
    ] = await Promise.all([
      Problem.countDocuments(userFilter),
      Problem.countDocuments({ ...userFilter, status: 'Solved' }),
      Problem.countDocuments({ ...userFilter, status: 'Revisit' }),

      Problem.aggregate([
        { $match: userFilter },
        {
          $group: {
            _id: '$difficulty',
            total: { $sum: 1 },
            solved: {
              $sum: { $cond: [{ $eq: ['$status', 'Solved'] }, 1, 0] },
            },
          },
        },
      ]),

      Problem.aggregate([
        { $match: userFilter },
        {
          $group: {
            _id: '$topic',
            total: { $sum: 1 },
            solved: {
              $sum: { $cond: [{ $eq: ['$status', 'Solved'] }, 1, 0] },
            },
          },
        },
        { $sort: { total: -1 } },
        { $limit: 10 },
      ]),

      Problem.aggregate([
        { $match: userFilter },
        {
          $group: {
            _id: '$platform',
            total: { $sum: 1 },
            solved: {
              $sum: { $cond: [{ $eq: ['$status', 'Solved'] }, 1, 0] },
            },
          },
        },
        { $sort: { total: -1 } },
      ]),

      Job.countDocuments(userFilter),
      Job.aggregate([
        { $match: userFilter },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),

      Job.find({
        ...userFilter,
        deadline: { $gte: now, $lte: nextWeek },
        status: { $nin: ['Offered', 'Rejected'] },
      })
        .sort({ deadline: 1 })
        .limit(5),

      Task.countDocuments(userFilter),
      Task.countDocuments({ ...userFilter, isCompleted: true }),
      Task.countDocuments({
        ...userFilter,
        isCompleted: false,
        deadline: { $ne: null, $lt: now },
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

      Task.find({ ...userFilter, isCompleted: false })
        .sort({ deadline: 1, priority: 1, createdAt: -1 })
        .limit(6),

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

      Note.countDocuments(userFilter),
      Resume.countDocuments(userFilter),

      Problem.find(userFilter)
        .sort({ createdAt: -1 })
        .limit(5),

      Job.find(userFilter)
        .sort({ appliedDate: -1, createdAt: -1 })
        .limit(5),
    ]);

    res.json({
      success: true,
      data: {
        dsa: {
          total: problemsTotal,
          solved: problemsSolved,
          revisit: problemsRevisit,
          unsolved: problemsTotal - problemsSolved - problemsRevisit,
          byDifficulty: problemsByDifficulty,
          byTopic: problemsByTopic,
          byPlatform: problemsByPlatform,
          recent: recentProblems,
        },
        jobs: {
          total: jobsTotal,
          byStatus: jobsByStatus,
          upcomingDeadlinesCount: upcomingJobDeadlines.length,
          upcomingDeadlines: upcomingJobDeadlines,
          recent: recentJobs,
        },
        tasks: {
          total: tasksTotal,
          completed: tasksCompleted,
          pending: tasksTotal - tasksCompleted,
          overdue: tasksOverdue,
          byTopic: tasksByTopic,
          byPriority: tasksByPriority,
          upcoming: upcomingTasks,
        },
        interview: {
          total: questionsTotal,
          revised: questionsRevised,
          pending: questionsTotal - questionsRevised,
          bySubject: questionsBySubject,
        },
        counts: {
          notes: notesCount,
          resumes: resumesCount,
        },
      },
    });
  } catch (err) {
    next(err);
  }
};
