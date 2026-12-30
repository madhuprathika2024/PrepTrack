const { validationResult } = require('express-validator');

/**
 * Express middleware that checks validation results from express-validator.
 * Sends a 400 JSON response with the first validation message if invalid.
 */
const validateRequest = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: errors.array()[0].msg,
      errors: errors.array(),
    });
  }
  next();
};

module.exports = validateRequest;
