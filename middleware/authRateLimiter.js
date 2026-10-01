const rateLimit = require("express-rate-limit");

const authRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    limit: 10, // Maximum 10 attempts
    standardHeaders: "draft-8",
    legacyHeaders: false,
    skipSuccessfulRequests: true,

    message: {
        success: false,
        message: "Too many authentication attempts. Please try again later."
    }
});

module.exports = authRateLimiter;