
const Job = require('../models/Job');
const Resume = require('../models/Resume');

async function validateResumeOwnership(resumeId, userId) {
  if (!resumeId) return true;

  const resume = await Resume.findOne({
    _id: resumeId,
    userId,
  });

  return !!resume;
}

/** GET /api/jobs */
exports.getJobs = async (req, res, next) => {
  try {
    const filter = { userId: req.user._id };

    if (req.query.status) {
      filter.status = req.query.status;
    }

    if (req.query.search) {
      const q = req.query.search.trim();

      filter.$or = [
        { company: { $regex: q, $options: 'i' } },
        { role: { $regex: q, $options: 'i' } },
      ];
    }

    const jobs = await Job.find(filter)
      .populate('resumeId', 'label version targetRole')
      .sort({ appliedDate: -1, createdAt: -1 });

    res.json({ success: true, count: jobs.length, data: jobs });
  } catch (err) {
    next(err);
  }
};

/** GET /api/jobs/stats */
exports.getJobStats = async (req, res, next) => {
  try {
    const now = new Date();
    const week = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    const userFilter = { userId: req.user._id };

    const [total, byStatus, upcomingDeadlines] = await Promise.all([
      Job.countDocuments(userFilter),

      Job.aggregate([
        { $match: userFilter },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),

      Job.countDocuments({
        ...userFilter,
        deadline: { $gte: now, $lte: week },
        status: { $nin: ['Offered', 'Rejected'] },
      }),
    ]);

    res.json({
      success: true,
      data: { total, byStatus, upcomingDeadlines },
    });
  } catch (err) {
    next(err);
  }
};

/** POST /api/jobs */
exports.createJob = async (req, res, next) => {
  try {
    const payload = {
      ...req.body,
      userId: req.user._id,
    };

    if (!payload.resumeId) payload.resumeId = null;
    if (!payload.deadline) payload.deadline = null;

    // Verify resume ownership
    if (payload.resumeId) {
      const isOwner = await validateResumeOwnership(
        payload.resumeId,
        req.user._id
      );

      if (!isOwner) {
        return res.status(403).json({
          success: false,
          message: 'You cannot attach another user’s resume',
        });
      }
    }

    const job = await Job.create(payload);

    const populated = await job.populate(
      'resumeId',
      'label version targetRole'
    );

    res.status(201).json({ success: true, data: populated });
  } catch (err) {
    next(err);
  }
};

/** PUT /api/jobs/:id */
exports.updateJob = async (req, res, next) => {
  try {
    const payload = { ...req.body };

    delete payload.userId;

    if (payload.resumeId === '') payload.resumeId = null;
    if (payload.deadline === '') payload.deadline = null;

    // Verify resume ownership
    if (payload.resumeId) {
      const isOwner = await validateResumeOwnership(
        payload.resumeId,
        req.user._id
      );

      if (!isOwner) {
        return res.status(403).json({
          success: false,
          message: 'You cannot attach another user’s resume',
        });
      }
    }

    const job = await Job.findOneAndUpdate(
      {
        _id: req.params.id,
        userId: req.user._id,
      },
      payload,
      {
        new: true,
        runValidators: true,
      }
    ).populate('resumeId', 'label version targetRole');

    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job not found',
      });
    }

    res.json({ success: true, data: job });
  } catch (err) {
    next(err);
  }
};

/** DELETE /api/jobs/:id */
exports.deleteJob = async (req, res, next) => {
  try {
    const job = await Job.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job not found',
      });
    }

    res.json({
      success: true,
      message: 'Job application deleted',
    });
  } catch (err) {
    next(err);
  }
};
