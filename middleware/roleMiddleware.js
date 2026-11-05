const logger = require("../utils/logger");

const authorizeRoles = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.user) {
            logger.warn("Access denied: not authenticated", {
                method: req.method,
                path: req.originalUrl,
                ip: req.ip
            });

            return res.status(401).json({
                success: false,
                message: "Authentication required."
            });
        }

        if (!allowedRoles.includes(req.user.role)) {
            // An access-control failure is a key security event.
            logger.warn("Access denied: insufficient role", {
                userId: req.user.id,
                role: req.user.role,
                requiredRoles: allowedRoles,
                method: req.method,
                path: req.originalUrl,
                ip: req.ip
            });

            return res.status(403).json({
                success: false,
                message: "You do not have permission to access this resource."
            });
        }

        next();
    };
};

module.exports = authorizeRoles;