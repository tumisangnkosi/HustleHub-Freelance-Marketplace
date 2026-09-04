const { body } = require("express-validator");

const registerRules = [
    body("fullName")
    .trim()
    .notEmpty().withMessage("Full name is required.")
    .isLength({ min: 2, max: 100 }).withMessage("Full name must be between 2 and 100 characters.")
    .escape(),

     body("email")
    .trim()
    .notEmpty().withMessage("Email is required.")
    .isEmail().withMessage("Please provide a valid email address.")
    .normalizeEmail(),

     body("password")
    .notEmpty().withMessage("Password is required.")
    .isLength({ min: 8 }).withMessage("Password must be at least 8 characters long.")
    .matches(/\d/).withMessage("Password must contain at least one number.")
    .matches(/[A-Z]/).withMessage("Password must contain at least one uppercase letter."),

     body("role")
    .optional()
    .isIn(["client", "freelancer"]).withMessage("Role must be either 'client' or 'freelancer'.")
];


const loginRules = [
    body("email")
    .trim()
    .notEmpty().withMessage("Email is required.")
    .isEmail().withMessage("Please provide a valid email address.")
    .normalizeEmail(),

     body("password")
    .notEmpty().withMessage("Password is required.")
];

module.exports = { registerRules, loginRules };