// Central error handler — catches anything the routes/controllers miss.
// The FOUR parameters (err, req, res, next) are how Express recognizes
// this function as an error handler.
function errorHandler(err, req, res, next) {
  // Body larger than the configured limit (10mb)
  if (err.type === 'entity.too.large') {
    return res.status(413).json({
      success: false,
      message: 'Payload too large. Maximum allowed size is 10 MB.',
    });
  }

  // Malformed JSON in the request body
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'Invalid JSON in request body.',
    });
  }

  console.error('Unexpected error:', err);
  return res.status(500).json({
    success: false,
    message: 'Internal server error',
  });
}

module.exports = errorHandler;
