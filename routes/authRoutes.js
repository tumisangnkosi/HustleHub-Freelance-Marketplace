const express = require("express");

const {
    register,
    login,
    getProfile
} = require("../controllers/authController");

const authMiddleware = require("../middleware/authMiddleware");

const validate = require("../middleware/validate");
const { registerRules, loginRules } = require("../validators/authValidators");

const router = express.Router();


// Register
// POST /api/auth/register
router.post("/register", validate(registerRules), register);


// Login
// POST /api/auth/login
router.post("/login", validate(loginRules), login);


// Protected profile
// GET /api/auth/profile
router.get(
    "/profile",
    authMiddleware,
    getProfile
);


module.exports = router;