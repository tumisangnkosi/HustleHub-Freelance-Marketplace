const { createLogger, format, transports } = require("winston");

const isProduction = process.env.NODE_ENV === "production";

// Central Winston logger used by the whole API.
// Every entry is written as one line of JSON containing a timestamp,
// a level, a message and extra metadata (userId, ip, path, ...).
const logger = createLogger({
    // LOG_LEVEL can override the default. Production defaults to "info"
    // so that noisy debug output is not written to disk.
    level: process.env.LOG_LEVEL || (isProduction ? "info" : "debug"),

    // Added to every log line so entries are easy to filter in a log tool.
    defaultMeta: { service: "hustlehub-api" },

    format: format.combine(
        format.timestamp(),
        format.errors({ stack: true }),
        format.json()
    ),

    transports: [
        // Live output (terminal / docker logs)
        new transports.Console(),

        // Only errors (HTTP 5xx, database failures, crashes)
        new transports.File({ filename: "logs/error.log", level: "error" }),

        // Everything at or above the configured level
        new transports.File({ filename: "logs/combined.log" })
    ]
});

module.exports = logger;