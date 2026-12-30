
const express = require('express');
const router = express.Router();
const { body } = require('express-validator');

const ctrl = require('../controllers/resumesController');
const downloadCtrl = require('../controllers/resumeDownloadController');

const validateRequest = require('../utils/validate');
const { protect } = require('../middleware/auth');

const createValidation = [
  body('label').trim().notEmpty().withMessage('Resume label is required'),
];

const updateValidation = [
  body('label')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Resume label cannot be empty'),
];

// Protect all resume routes
router.use(protect);

// Resume CRUD routes
router.get('/', ctrl.getResumes);
router.post('/', createValidation, validateRequest, ctrl.createResume);
router.put('/:id', updateValidation, validateRequest, ctrl.updateResume);
router.delete('/:id', ctrl.deleteResume);

// Secure resume download route
router.get('/:id/download', downloadCtrl.downloadResume);

module.exports = router;
router.get('/:id/download', downloadCtrl.downloadResume);

module.exports = router;