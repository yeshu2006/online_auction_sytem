const { validationResult } = require('express-validator');

/**
 * Collects express-validator errors and returns a clean 400 JSON response.
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (errors.isEmpty()) {
    return next();
  }

  return res.status(400).json({
    message: errors.array()[0].msg,
    errors: errors.array().map((err) => ({
      field: err.path,
      message: err.msg,
    })),
  });
};

module.exports = validate;
