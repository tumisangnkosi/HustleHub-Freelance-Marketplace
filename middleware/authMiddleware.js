const jwt = require("jsonwebtoken");
const logger = require("../utils/logger");

// Sends a 401 response and records why the request was rejected.
// The tokens themselves are NEVER written to the log.
const reject = (req, res, message, reason) => {
    logger.warn("Authentication rejected", {
        reason,
        method: req.method,
        path: req.originalUrl,
        ip: req.ip
    });

    return res.status(401).json({
        success: false,
        message
    });
};

const authMiddleware = (req, res, next) => {

    try {

        // Get Authorization header
        const authHeader =
            req.headers.authorization;

        // Check that the header exists
        if (!authHeader) {
            return reject(
                req, res,
                "Authentication required.",
                "missing_header"
            );
        }

        // Check Bearer format
        if (!authHeader.startsWith("Bearer ")) {
            return reject(
                req, res,
                "Invalid authentication format.",
                "invalid_format"
            );
        }

        // Extract JWT
        const token =
            authHeader.split(" ")[1];

        if (!token) {
            return reject(
                req, res,
                "Authentication token missing.",
                "missing_token"
            );
        }

        // Verify JWT
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET,
            {
                issuer:
                    process.env.JWT_ISSUER ||
                    "hustlehub-api",

                audience:
                    process.env.JWT_AUDIENCE ||
                    "hustlehub-users"
            }
        );

        // Store decoded user information
        // so protected routes can access it
        req.user = decoded;

        // Continue to protected route
        next();

    } catch (error) {

        if (error.name === "TokenExpiredError") {
            return reject(
                req, res,
                "Authentication token has expired.",
                "token_expired"
            );
        }

        if (error.name === "JsonWebTokenError") {
            return reject(
                req, res,
                "Invalid authentication token.",
                "invalid_token"
            );
        }

        return reject(
            req, res,
            "Authentication failed.",
            "unknown_error"
        );
    }
};

module.exports = authMiddleware;