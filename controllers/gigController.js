const Gig = require("../models/Gig");
const AppError = require("../utils/AppError");
const logger = require("../utils/logger");

/**
 * POST /api/gigs
 * Freelancer creates a gig. Ownership is derived from the token, NOT the body.
 */
const createGig = async (req, res, next) => {
    try {
        const { title, description, category, price, deliveryDays, imageUrl } = req.body;

        const gig = await Gig.create({
            title,
            description,
            category,
            price,
            deliveryDays,
            imageUrl: imageUrl || "",
            // Security: NEVER trust req.body.freelancer. Always use the token's user id.
            freelancer: req.user.id
        });

        logger.info("Gig created", {
            gigId: gig._id.toString(),
            freelancerId: req.user.id
        });

        return res.status(201).json({
            success: true,
            message: "Gig created successfully.",
            data: { gig }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/gigs
 * Public list of gigs with optional filters:
 *  - ?mine=true (requires auth) → only current freelancer's gigs
 *  - ?category=Web%20Development
 *  - ?search=keyword
 *  - ?minPrice=100&maxPrice=1000
 *  - ?page=1&limit=10
 */
const getAllGigs = async (req, res, next) => {
    try {
        const {
            mine,
            category,
            search,
            minPrice,
            maxPrice,
            page = 1,
            limit = 12
        } = req.query;

        const filter = {};

        // If mine=true, we require an authenticated freelancer
        if (mine === "true") {
            if (!req.user || req.user.role !== "freelancer") {
                return next(
                    new AppError("Authentication required to list your gigs.", 401)
                );
            }
            filter.freelancer = req.user.id;
        }

        if (category) {
            filter.category = category;
        }

        if (search) {
            // Uses the text index created on the model
            filter.$text = { $search: String(search) };
        }

        if (minPrice || maxPrice) {
            filter.price = {};
            if (minPrice) filter.price.$gte = Number(minPrice);
            if (maxPrice) filter.price.$lte = Number(maxPrice);
        }

        // Sanitise pagination
        const pageNum = Math.max(1, parseInt(page, 10) || 1);
        const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));
        const skip = (pageNum - 1) * limitNum;

        const [gigs, total] = await Promise.all([
            Gig.find(filter)
                .populate("freelancer", "fullName email")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limitNum),
            Gig.countDocuments(filter)
        ]);

        return res.status(200).json({
            success: true,
            data: {
                gigs,
                pagination: {
                    page: pageNum,
                    limit: limitNum,
                    total,
                    pages: Math.ceil(total / limitNum)
                }
            }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/gigs/:id
 * Public single-gig retrieval.
 */
const getGigById = async (req, res, next) => {
    try {
        const gig = await Gig.findById(req.params.id)
            .populate("freelancer", "fullName email");

        if (!gig) {
            return next(new AppError("Gig not found.", 404));
        }

        return res.status(200).json({
            success: true,
            data: { gig }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * PUT /api/gigs/:id
 * Freelancer updates their OWN gig only.
 */
const updateGig = async (req, res, next) => {
    try {
        const gig = await Gig.findById(req.params.id);

        if (!gig) {
            return next(new AppError("Gig not found.", 404));
        }

        // Ownership check — a different freelancer cannot touch this gig.
        if (gig.freelancer.toString() !== req.user.id) {
            logger.warn("Unauthorised gig update attempt", {
                gigId: gig._id.toString(),
                attemptedBy: req.user.id,
                owner: gig.freelancer.toString()
            });
            return next(
                new AppError("You are not allowed to modify this gig.", 403)
            );
        }

        // Whitelist updatable fields. Prevents mass-assignment of `freelancer` etc.
        const updatable = ["title", "description", "category", "price", "deliveryDays", "imageUrl"];
        for (const key of updatable) {
            if (req.body[key] !== undefined) {
                gig[key] = req.body[key];
            }
        }

        await gig.save();

        logger.info("Gig updated", {
            gigId: gig._id.toString(),
            updatedBy: req.user.id
        });

        return res.status(200).json({
            success: true,
            message: "Gig updated successfully.",
            data: { gig }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * DELETE /api/gigs/:id
 * Freelancer deletes their OWN gig only.
 */
const deleteGig = async (req, res, next) => {
    try {
        const gig = await Gig.findById(req.params.id);

        if (!gig) {
            return next(new AppError("Gig not found.", 404));
        }

        if (gig.freelancer.toString() !== req.user.id) {
            logger.warn("Unauthorised gig delete attempt", {
                gigId: gig._id.toString(),
                attemptedBy: req.user.id,
                owner: gig.freelancer.toString()
            });
            return next(
                new AppError("You are not allowed to delete this gig.", 403)
            );
        }

        await gig.deleteOne();

        logger.info("Gig deleted", {
            gigId: gig._id.toString(),
            deletedBy: req.user.id
        });

        return res.status(200).json({
            success: true,
            message: "Gig deleted successfully."
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    createGig,
    getAllGigs,
    getGigById,
    updateGig,
    deleteGig
};