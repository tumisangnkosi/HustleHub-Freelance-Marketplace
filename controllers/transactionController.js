const mongoose = require("mongoose");
const Transaction = require("../models/Transaction");
const AppError = require("../utils/AppError");

/**
 * GET /api/transactions/my
 * Returns transactions belonging to the logged-in user.
 */
const getMyTransactions = async (req, res, next) => {
    try {
        // Step 1: Identify the logged-in user.
        const userId = req.user.id;
        const userRole = req.user.role;

        // Step 2: Filter by the user's role.
        const filter = {};

        if (userRole === "client") {
            filter.client = userId;
        } else if (userRole === "freelancer") {
            filter.freelancer = userId;
        } else {
            return next(
                new AppError("Access denied.", 403)
            );
        }

        // Step 3: Retrieve only authorised transactions.
        const transactions = await Transaction.find(filter)
            .populate({
                path: "booking",
                select: "gig status",
                populate: {
                    path: "gig",
                    select: "title category"
                }
            })
            .sort({ createdAt: -1 });

        // Step 4: Return transaction history.
        return res.status(200).json({
            success: true,
            message: "Transaction history retrieved successfully.",
            data: {
                transactions,
                total: transactions.length
            }
        });

    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/transactions/income
 * Calculates simulated revenue for the logged-in freelancer.
 */
const getFreelancerIncome = async (req, res, next) => {
    try {
        // Step 1: Identify the authenticated freelancer.
        const freelancerId = req.user.id;

        // Step 2: Calculate income and transaction counts.
        const results = await Transaction.aggregate([
            {
                $match: {
                    freelancer: new mongoose.Types.ObjectId(
                        freelancerId
                    )
                }
            },
            {
                $group: {
                    _id: "$status",
                    totalAmount: { $sum: "$amount" },
                    count: { $sum: 1 }
                }
            }
        ]);

        // Step 3: Prepare the income summary.
        const summary = {
            totalIncome: 0,
            completedTransactions: 0,
            refundedTransactions: 0,
            refundedAmount: 0
        };

        // Step 4: Process each transaction status.
        for (const result of results) {
            if (result._id === "completed") {
                summary.totalIncome = result.totalAmount;
                summary.completedTransactions = result.count;
            }

            if (result._id === "refunded") {
                summary.refundedTransactions = result.count;
                summary.refundedAmount = result.totalAmount;
            }
        }

        // Step 5: Return the income summary.
        return res.status(200).json({
            success: true,
            message: "Freelancer income retrieved successfully.",
            data: {
                income: summary
            }
        });

    } catch (error) {
        next(error);
    }
};

module.exports = {
    getMyTransactions,
    getFreelancerIncome
};
