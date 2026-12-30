/**
 * Centralized error handling middleware.
 *
 * In Express, any error passed to next(err) lands here.
 * This keeps error formatting consistent across all routes.
 *
 * Why centralize?
 * Without this, each route would need its own try/catch + res.json() error block.
 * With this, controllers just call next(err) and this handles the response.
 */
const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Something went wrong on the server';

  // Mongoose validation error (e.g. required field missing)
  if (err.name === 'ValidationError') {
    statusCode = 400;
    const errors = Object.values(err.errors).map(e => e.message);
    message = errors.join(', ');
  }

  // Mongoose cast error (e.g. invalid ObjectId format)
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  }

  // MongoDB duplicate key error (e.g. unique constraint)
  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue)[0];
    message = `A record with this ${field} already exists`;
  }

  if (process.env.NODE_ENV === 'development') {
    console.error(`[Error] ${statusCode} ${message}`, err.stack);
  }

  res.status(statusCode).json({
    success: false,
    message,
  });
};

module.exports = errorHandler;
