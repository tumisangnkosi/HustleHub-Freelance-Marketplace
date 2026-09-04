const express = require("express");

const {
    register,
    login,
    getProfile
} = require("../controllers/authController");

const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();


// Register
// POST /api/auth/register
router.post("/register", register);


// Login
// POST /api/auth/login
router.post("/login", login);


// Protected profile
// GET /api/auth/profile
router.get(
    "/profile",
    authMiddleware,
    getProfile
);


module.exports = router;