const jwt = require("jsonwebtoken");

const optionalAuth = (req, res, next) => {
    const authHeader = req.headers.authorization;

    // No header → anonymous browsing, that's fine
    if (!authHeader) {
        return next();
    }

    if (!authHeader.startsWith("Bearer ")) {
        return next();
    }

    const token = authHeader.split(" ")[1];
    if (!token) {
        return next();
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET, {
            issuer: process.env.JWT_ISSUER || "hustlehub-api",
            audience: process.env.JWT_AUDIENCE || "hustlehub-users"
        });

        req.user = decoded;
    } catch (error) {
        // Invalid token on an optional route → treat as anonymous.
        // Do NOT fail the request, otherwise public browsing breaks when
        // a stale token is in localStorage.
    }

    next();
};

module.exports = optionalAuth;