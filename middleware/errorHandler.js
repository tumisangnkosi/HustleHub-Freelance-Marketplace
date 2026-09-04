const logger = require("../utils/logger");

const errorHandler = (err, req, res, next) => {
    const statusCode = err.statusCode || 500;
    const isOperational = err.isOperational || false;

    logger.error(err.message, {
        stack: err.stack,
        path: req.originalUrl,
        method: req.method,
        statusCode
    });


     // Never leak internals for unexpected (non-operational) errors
     const message = isOperational
     ? err.message
     : "Something went wrong. Please try again later."

     return res.status(statusCode).json({
        success: false,
        message
     });
};

module.exports = errorHandler; 