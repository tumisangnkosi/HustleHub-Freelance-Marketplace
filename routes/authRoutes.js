const authRateLimiter = require("../middleware/authRateLimiter");
const express = require("express");

const {
    register,
    login,
    refresh,
    logout,
    getProfile
} = require("../controllers/authController");

const authMiddleware = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const validate = require("../middleware/validate");

const {
    registerRules,
    loginRules
} = require("../validators/authValidators");

const router = express.Router();

// Register
// POST /api/auth/register
router.post(
    "/register",
    authRateLimiter,
    validate(registerRules),
    register
);

// Login
// POST /api/auth/login
router.post(
    "/login",
    authRateLimiter,
    validate(loginRules),
    login
);

// Refresh access and refresh tokens
// POST /api/auth/refresh
router.post(
    "/refresh",
    authRateLimiter,
    refresh
);

// Logout and revoke refresh token
// POST /api/auth/logout
router.post(
    "/logout",
    authMiddleware,
    logout
);

// Protected profile
// GET /api/auth/profile
router.get(
    "/profile",
    authMiddleware,
    getProfile
);

// Freelancer-only test route
// GET /api/auth/freelancer-only
router.get(
    "/freelancer-only",
    authMiddleware,
    authorizeRoles("freelancer"),
    (req, res) => {
        res.status(200).json({
            success: true,
            message: "You have access to the freelancer area.",
            user: {
                id: req.user.id,
                role: req.user.role
            }
        });
    }
);

module.exports = router;