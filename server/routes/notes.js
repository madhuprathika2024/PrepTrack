
const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const ctrl = require('../controllers/notesController');
const validateRequest = require('../utils/validate');
const { protect } = require('../middleware/auth');

const NOTE_COLORS = ['yellow', 'blue', 'green', 'pink', 'purple', 'orange', 'default'];

// Protect all Notes routes
router.use(protect);

const createValidation = [
  body('color').optional().isIn(NOTE_COLORS).withMessage('Invalid color value'),
];

const updateValidation = [
  body('color').optional().isIn(NOTE_COLORS).withMessage('Invalid color value'),
];

// Put /reorder before /:id
router.put('/reorder', ctrl.reorderNotes);
router.get('/', ctrl.getNotes);
router.post('/', createValidation, validateRequest, ctrl.createNote);
router.put('/:id', updateValidation, validateRequest, ctrl.updateNote);
router.delete('/:id', ctrl.deleteNote);

module.exports = router;
