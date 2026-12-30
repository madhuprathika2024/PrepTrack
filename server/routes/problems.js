
const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const ctrl = require('../controllers/problemsController');
const validateRequest = require('../utils/validate');
const { protect } = require('../middleware/auth');

const createValidation = [
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('platform').trim().notEmpty().withMessage('Platform is required'),
  body('topic').trim().notEmpty().withMessage('Topic is required'),
  body('difficulty')
    .isIn(['Easy', 'Medium', 'Hard'])
    .withMessage('Difficulty must be Easy, Medium, or Hard'),
  body('status')
    .optional()
    .isIn(['Unsolved', 'Solved', 'Revisit'])
    .withMessage('Invalid status'),
];

const updateValidation = [
  body('title').optional().trim().notEmpty(),
  body('platform').optional().trim().notEmpty(),
  body('topic').optional().trim().notEmpty(),
  body('difficulty').optional().isIn(['Easy', 'Medium', 'Hard']),
  body('status').optional().isIn(['Unsolved', 'Solved', 'Revisit']),
];

// Protect every DSA route
router.use(protect);

router.get('/stats', ctrl.getProblemStats);
router.get('/', ctrl.getProblems);
router.post('/', createValidation, validateRequest, ctrl.createProblem);
router.put('/:id', updateValidation, validateRequest, ctrl.updateProblem);
router.delete('/:id', ctrl.deleteProblem);

module.exports = router;
