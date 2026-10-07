const { body, param } = require("express-validator");

const CATEGORIES = [
    "Web Development",
    "Mobile Development",
    "Graphic Design",
    "Writing",
    "Digital Marketing",
    "Data & Analytics",
    "Other"
];

const createGigRules = [
    body("title")
        .exists({ checkFalsy: true }).withMessage("Title is required.")
        .isString().withMessage("Title must be text.")
        .trim()
        .isLength({ min: 3, max: 120 })
        .withMessage("Title must be between 3 and 120 characters."),

    body("description")
        .exists({ checkFalsy: true }).withMessage("Description is required.")
        .isString().withMessage("Description must be text.")
        .trim()
        .isLength({ min: 20, max: 2000 })
        .withMessage("Description must be between 20 and 2000 characters."),

    body("category")
        .exists({ checkFalsy: true }).withMessage("Category is required.")
        .isIn(CATEGORIES)
        .withMessage(`Category must be one of: ${CATEGORIES.join(", ")}.`),

    body("price")
        .exists({ checkFalsy: true }).withMessage("Price is required.")
        .isFloat({ min: 1, max: 1_000_000 })
        .withMessage("Price must be a number between 1 and 1,000,000."),

    body("deliveryDays")
        .exists({ checkFalsy: true }).withMessage("Delivery days is required.")
        .isInt({ min: 1, max: 365 })
        .withMessage("Delivery days must be between 1 and 365."),

    body("imageUrl")
        .optional({ checkFalsy: true })
        .isString().withMessage("Image URL must be text.")
        .trim()
        .isLength({ max: 500 })
        .withMessage("Image URL must be at most 500 characters.")
        .custom((value) => {
            if (!value) return true;
            // Only allow http/https URLs; blocks javascript:, data:, etc.
            try {
                const url = new URL(value);
                if (!["http:", "https:"].includes(url.protocol)) {
                    throw new Error("Image URL must use http or https.");
                }
                return true;
            } catch {
                throw new Error("Image URL must be a valid URL.");
            }
        })
];

// Update allows partial updates — every field is optional.
const updateGigRules = [
    body("title")
        .optional()
        .isString().withMessage("Title must be text.")
        .trim()
        .isLength({ min: 3, max: 120 })
        .withMessage("Title must be between 3 and 120 characters."),

    body("description")
        .optional()
        .isString().withMessage("Description must be text.")
        .trim()
        .isLength({ min: 20, max: 2000 })
        .withMessage("Description must be between 20 and 2000 characters."),

    body("category")
        .optional()
        .isIn(CATEGORIES)
        .withMessage(`Category must be one of: ${CATEGORIES.join(", ")}.`),

    body("price")
        .optional()
        .isFloat({ min: 1, max: 1_000_000 })
        .withMessage("Price must be a number between 1 and 1,000,000."),

    body("deliveryDays")
        .optional()
        .isInt({ min: 1, max: 365 })
        .withMessage("Delivery days must be between 1 and 365."),

    body("imageUrl")
        .optional({ checkFalsy: true })
        .isString()
        .trim()
        .isLength({ max: 500 })
        .withMessage("Image URL must be at most 500 characters.")
        .custom((value) => {
            if (!value) return true;
            try {
                const url = new URL(value);
                if (!["http:", "https:"].includes(url.protocol)) {
                    throw new Error();
                }
                return true;
            } catch {
                throw new Error("Image URL must be a valid http(s) URL.");
            }
        })
];

// Validates that :id is a real Mongo ObjectId
const gigIdRule = [
    param("id")
        .isMongoId()
        .withMessage("Invalid gig id.")
];

module.exports = {
    CATEGORIES,
    createGigRules,
    updateGigRules,
    gigIdRule
};