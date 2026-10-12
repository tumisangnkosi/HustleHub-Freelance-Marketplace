
const express = require("express");

const {
    getMyTransactions,
    getFreelancerIncome
} = require("../controllers/transactionController");

const authMiddleware = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const router = express.Router();

/**
 * GET /api/transactions/my
 * Clients and freelancers view their own transactions.
 */
router.get(
    "/my",
    authMiddleware,
    authorizeRoles("client", "freelancer"),
    getMyTransactions
);

/**
 * GET /api/transactions/income
 * Only freelancers can view their own income.
 */
router.get(
    "/income",
    authMiddleware,
    authorizeRoles("freelancer"),
    getFreelancerIncome
);

module.exports = router;
