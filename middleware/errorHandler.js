const logger = require("../utils/logger");

const errorHandler = (err, req, res, next) => {
    const statusCode = err.statusCode || 500;
    const isOperational = err.isOperational || false;

    const details = {
        path: req.originalUrl,
        method: req.method,
        statusCode,
        userId: req.user ? req.user.id : undefined,
        ip: req.ip
    };

    if (statusCode >= 500) {
        // Server faults are logged as "error" (with the stack trace)
        // and also reach logs/error.log.
        logger.error(err.message, { ...details, stack: err.stack });
    } else {
        // Client mistakes (404, 403, 409 ...) are logged as "warn".
        logger.warn(err.message, details);
    }

    // Never leak internals for unexpected (non-operational) errors
    const message = isOperational
        ? err.message
        : "Something went wrong. Please try again later.";

    return res.status(statusCode).json({
        success: false,
        message
    });
};

module.exports = errorHandler;