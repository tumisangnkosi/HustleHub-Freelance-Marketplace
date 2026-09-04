const { validatoionResult } = require("express-validator");
const logger = require("../utils/logger");

// Runs an array of express-validator chains, then checks the result.
// Usage: router.post("/register", validate(registerRules), register)
const validate = (validations) => {
    return async (req, res, next) => {
        await Promise.all(validations.map((rule) => rule.run(req)));

        const errors = validatoionResult(req);

        if (errors.isEmpty()) {
            return next();
        }

        const formattedErrors = errors.array().map((err) => ({
            field: err.path,
            message: err.msg
        }));

        logger.warn("Validation failed", {
            path: req.originalUrl,
            method: req.method,
            errors: formattedErrors
        });

        return res.status(422).json({
            success: false,
            message: "Validation failed.",
            errors: formattedErrors
        });
    };
};

module.exports = validate;