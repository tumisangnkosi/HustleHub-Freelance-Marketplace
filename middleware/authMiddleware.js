const jwt = require("jsonwebtoken");

const authMiddleware = (req, res, next) => {

    try {

        // Get Authorization header
        const authHeader =
            req.headers.authorization;

        // Check that the header exists
        if (!authHeader) {
            return res.status(401).json({
                success: false,
                message: "Authentication required."
            });
        }

        // Check Bearer format
        if (!authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                message: "Invalid authentication format."
            });
        }

        // Extract JWT
        const token =
            authHeader.split(" ")[1];

        if (!token) {
            return res.status(401).json({
                success: false,
                message: "Authentication token missing."
            });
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
            return res.status(401).json({
                success: false,
                message: "Authentication token has expired."
            });
        }

        if (error.name === "JsonWebTokenError") {
            return res.status(401).json({
                success: false,
                message: "Invalid authentication token."
            });
        }

        return res.status(401).json({
            success: false,
            message: "Authentication failed."
        });
    }
};

module.exports = authMiddleware;