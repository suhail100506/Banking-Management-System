export const errorHandler = (err, req, res, next) => {
  console.error('--- Error Handler ---');
  console.error(err);

  // Mongoose duplicate key error (Code 11000)
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    const val = err.keyValue ? err.keyValue[field] : '';
    return res.status(409).json({
      message: `Conflict: A document with this ${field} already exists.`,
      error: 'ConflictError',
      field,
      value: val
    });
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map((el) => el.message);
    return res.status(400).json({
      message: `Invalid input data: ${errors.join(', ')}`,
      error: 'ValidationError',
      errors: err.errors
    });
  }

  // Mongoose cast error (e.g. invalid ObjectId)
  if (err.name === 'CastError') {
    return res.status(400).json({
      message: `Invalid ${err.path}: ${err.value}`,
      error: 'CastError'
    });
  }

  // Default server error
  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    message: err.message || 'Internal Server Error',
    error: err.name || 'ServerError',
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
  });
};
