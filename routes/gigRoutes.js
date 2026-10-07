const express = require("express");

const {
    createGig,
    getAllGigs,
    getGigById,
    updateGig,
    deleteGig
} = require("../controllers/gigController");

const authMiddleware = require("../middleware/authMiddleware");
const optionalAuth = require("../middleware/optionalAuth");
const authorizeRoles = require("../middleware/roleMiddleware");
const validate = require("../middleware/validate");

const {
    createGigRules,
    updateGigRules,
    gigIdRule
} = require("../validators/gigValidators");

const rateLimit = require("express-rate-limit");

// Stricter rate limit for write operations (spam prevention).
// Auth limiter from teammate is 10/15min — suitable for writes too.
const writeRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30, // 30 writes per 15 min
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many write requests. Please slow down."
    }
});

const router = express.Router();

// Public browsing (optional auth so ?mine=true works)
// GET /api/gigs
router.get("/", optionalAuth, getAllGigs);

// Public single gig
// GET /api/gigs/:id
router.get("/:id", validate(gigIdRule), getGigById);

// Create — freelancers only
// POST /api/gigs
router.post(
    "/",
    authMiddleware,
    authorizeRoles("freelancer"),
    writeRateLimiter,
    validate(createGigRules),
    createGig
);

// Update — freelancers only (ownership enforced in controller)
// PUT /api/gigs/:id
router.put(
    "/:id",
    authMiddleware,
    authorizeRoles("freelancer"),
    writeRateLimiter,
    validate([...gigIdRule, ...updateGigRules]),
    updateGig
);

// Delete — freelancers only (ownership enforced in controller)
// DELETE /api/gigs/:id
router.delete(
    "/:id",
    authMiddleware,
    authorizeRoles("freelancer"),
    writeRateLimiter,
    validate(gigIdRule),
    deleteGig
);

module.exports = router;