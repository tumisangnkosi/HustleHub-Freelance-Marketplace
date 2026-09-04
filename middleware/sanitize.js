// Recursively strips MongoDB operator keys ($gt, $ne, etc.)
// and dots from user input to prevent NoSQL injection.
const sanitizeValue = (value) => {
    if (Array.isArray(value)) {
        return value.map(sanitizeValue);
    }

    if (value !== null && typeof value === "object") {
        const clean = {};

        for (const key of Object.keys(value)) {
            if (key.startsWith("$") || key.includes(".")) {
                continue; // drop dangerous keys entirely
            }
            clean[key] = sanitizeValue(value[key]);
        }

        return clean;
    }

    return value;
};

const sanitizeInput = (req, res, next) => {
    if (req.body) {
        req.body = sanitizeValue(req.body);
    }

    // req.params is safe to reassign in Express 5; req.query is not,
    // so we mutate its keys in place instead of replacing the object.
    if (req.query && typeof req.query === "object") {
        for (const key of Object.keys(req.query)) {
            if (key.startsWith("$") || key.includes(".")) {
                delete req.query[key];
            } else {
                req.query[key] = sanitizeValue(req.query[key]);
            }
        }
    }

    next();
};

module.exports = sanitizeInput;