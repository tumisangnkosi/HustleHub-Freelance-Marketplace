const mongoose = require("mongoose");

const Transaction = require("../models/Transaction");
const logger = require("../utils/logger");
const {
    TAX_YEAR,
    ASSUMPTIONS,
    round2,
    estimateTax
} = require("../utils/taxService");

/**
 * GET /api/finance/summary
 * Returns the logged-in freelancer's gross income, estimated tax,
 * net income and a month-by-month breakdown for the dashboard chart.
 */
const getFinanceSummary = async (req, res, next) => {
    try {
        // Step 1: Identify the freelancer from the verified JWT.
        // The id is NEVER taken from the request body or URL.
        const freelancerId = new mongoose.Types.ObjectId(req.user.id);

        // Step 2: Ask MongoDB for two things in one query.
        //  - monthly: completed (non-refunded) income grouped by month
        //  - refunded: total of refunded transactions
        // South Africa has no daylight saving, so a fixed +02:00 offset
        // groups transactions into the correct local month.
        const [result] = await Transaction.aggregate([
            { $match: { freelancer: freelancerId } },
            {
                $facet: {
                    monthly: [
                        { $match: { status: "completed" } },
                        {
                            $group: {
                                _id: {
                                    $dateToString: {
                                        format: "%Y-%m",
                                        date: "$createdAt",
                                        timezone: "+02:00"
                                    }
                                },
                                gross: { $sum: "$amount" },
                                count: { $sum: 1 }
                            }
                        },
                        { $sort: { _id: 1 } }
                    ],
                    refunded: [
                        { $match: { status: "refunded" } },
                        {
                            $group: {
                                _id: null,
                                amount: { $sum: "$amount" },
                                count: { $sum: 1 }
                            }
                        }
                    ]
                }
            }
        ]);

        const monthly = (result && result.monthly) || [];
        const refunded =
            (result && result.refunded && result.refunded[0]) ||
            { amount: 0, count: 0 };

        // Step 3: Add up the months to get gross income.
        const grossIncome = round2(
            monthly.reduce((sum, month) => sum + month.gross, 0)
        );

        const completedTransactions = monthly.reduce(
            (sum, month) => sum + month.count,
            0
        );

        // Step 4: Estimate tax on the gross income.
        const estimate = estimateTax(grossIncome);

        // Step 5: Split the tax across months in proportion to income,
        // so the dashboard chart can show tax vs net for every month.
        const taxShare =
            grossIncome > 0 ? estimate.estimatedTax / grossIncome : 0;

        const monthlyIncome = monthly.map((month) => {
            const monthTax = round2(month.gross * taxShare);

            return {
                month: month._id,
                gross: round2(month.gross),
                estimatedTax: monthTax,
                net: round2(month.gross - monthTax),
                transactions: month.count
            };
        });

        // Step 6: Record the event for monitoring / audit purposes.
        logger.info("Finance summary generated", {
            userId: req.user.id,
            grossIncome: estimate.grossIncome,
            estimatedTax: estimate.estimatedTax,
            completedTransactions,
            ip: req.ip
        });

        // Step 7: Return the summary.
        return res.status(200).json({
            success: true,
            message: "Finance summary retrieved successfully.",
            data: {
                summary: {
                    taxYear: {
                        label: TAX_YEAR.label,
                        startsOn: TAX_YEAR.startsOn,
                        endsOn: TAX_YEAR.endsOn
                    },
                    grossIncome: estimate.grossIncome,
                    taxBeforeRebate: estimate.taxBeforeRebate,
                    rebateApplied: estimate.rebateApplied,
                    estimatedTax: estimate.estimatedTax,
                    netIncome: estimate.netIncome,
                    effectiveTaxRate: estimate.effectiveTaxRate,
                    marginalTaxRate: estimate.marginalTaxRate,
                    bracket: estimate.bracket,
                    taxFreeThreshold: TAX_YEAR.taxFreeThreshold,
                    completedTransactions,
                    refundedTransactions: refunded.count,
                    refundedAmount: round2(refunded.amount),
                    monthlyIncome,
                    assumptions: ASSUMPTIONS
                }
            }
        });

    } catch (error) {
        next(error);
    }
};

module.exports = { getFinanceSummary };