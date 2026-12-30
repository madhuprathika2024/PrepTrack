
const express = require('express');
const router = express.Router();
const { body } = require('express-validator');

const ctrl = require('../controllers/jobsController');
const validateRequest = require('../utils/validate');
const { protect } = require('../middleware/auth');

const JOB_STATUSES = [
  'Wishlist',
  'Applied',
  'OA',
  'Interview',
  'Offered',
  'Rejected',
];

const createValidation = [
  body('company').trim().notEmpty().withMessage('Company name is required'),
  body('role').trim().notEmpty().withMessage('Role is required'),
  body('status').optional().isIn(JOB_STATUSES).withMessage('Invalid status value'),
];

const updateValidation = [
  body('company').optional().trim().notEmpty().withMessage('Company name cannot be empty'),
  body('role').optional().trim().notEmpty().withMessage('Role cannot be empty'),
  body('status').optional().isIn(JOB_STATUSES).withMessage('Invalid status value'),
];

// All Jobs routes require authentication
router.use(protect);

router.get('/stats', ctrl.getJobStats);
router.get('/', ctrl.getJobs);
router.post('/', createValidation, validateRequest, ctrl.createJob);
router.put('/:id', updateValidation, validateRequest, ctrl.updateJob);
router.delete('/:id', ctrl.deleteJob);

module.exports = router;
