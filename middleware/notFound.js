const AppError = require("../utils/AppError");

const notFound = (req, res, next) => {
    // Backticks (not quotes) are required so ${req.originalUrl} is filled in.
    next(new AppError(`Route ${req.originalUrl} not found.`, 404));
};

module.exports = notFound;