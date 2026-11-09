const jwt = require("jsonwebtoken");

const generateRefreshToken = (user) => {
    return jwt.sign(
        {
            id: user._id.toString(),
            type: "refresh"
        },
        process.env.JWT_REFRESH_SECRET,
        {
            expiresIn: "7d",
            issuer: process.env.JWT_ISSUER || "hustlehub-api",
            audience: "hustlehub-refresh"
        }
    );
};

module.exports = generateRefreshToken;
