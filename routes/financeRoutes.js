const express = require("express");

const { getFinanceSummary } = require("../controllers/financeController");

const authMiddleware = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const router = express.Router();

/**
 * GET /api/finance/summary
 * Only authenticated freelancers can view their own
 * income and estimated tax.
 */
router.get(
    "/summary",
    authMiddleware,
    authorizeRoles("freelancer"),
    getFinanceSummary
);

module.exports = router;