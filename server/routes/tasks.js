
const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const ctrl = require('../controllers/tasksController');
const validateRequest = require('../utils/validate');
const { protect } = require('../middleware/auth');

const createValidation = [
  body('title').trim().notEmpty().withMessage('Task title is required'),
  body('priority')
    .optional()
    .isIn(['High', 'Medium', 'Low'])
    .withMessage('Priority must be High, Medium, or Low'),
];

const updateValidation = [
  body('title').optional().trim().notEmpty().withMessage('Task title cannot be empty'),
  body('priority')
    .optional()
    .isIn(['High', 'Medium', 'Low'])
    .withMessage('Priority must be High, Medium, or Low'),
];

router.use(protect);

router.get('/stats', ctrl.getTaskStats);
router.get('/', ctrl.getTasks);
router.post('/', createValidation, validateRequest, ctrl.createTask);
router.put('/:id', updateValidation, validateRequest, ctrl.updateTask);
router.delete('/:id', ctrl.deleteTask);

module.exports = router;
