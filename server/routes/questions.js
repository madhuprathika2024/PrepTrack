
const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const ctrl = require('../controllers/questionsController');
const validateRequest = require('../utils/validate');
const { protect } = require('../middleware/auth');

const createValidation = [
  body('subject').trim().notEmpty().withMessage('Subject is required'),
  body('question').trim().notEmpty().withMessage('Question text is required'),
];

const updateValidation = [
  body('subject').optional().trim().notEmpty().withMessage('Subject cannot be empty'),
  body('question').optional().trim().notEmpty().withMessage('Question text cannot be empty'),
];

router.use(protect);

router.get('/stats', ctrl.getQuestionStats);
router.get('/', ctrl.getQuestions);
router.post('/', createValidation, validateRequest, ctrl.createQuestion);
router.put('/:id', updateValidation, validateRequest, ctrl.updateQuestion);
router.delete('/:id', ctrl.deleteQuestion);

module.exports = router;
