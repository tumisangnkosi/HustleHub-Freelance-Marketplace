require("dotenv").config();

const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const hpp = require("hpp");
const rateLimit = require("express-rate-limit");
const https = require("https");
const fs = require("fs");
const path = require("path");

const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const gigRoutes = require("./routes/gigRoutes");
const bookingRoutes = require("./routes/bookingRoutes");
const transactionRoutes = require("./routes/transactionRoutes");
const financeRoutes = require("./routes/financeRoutes");
const sanitizeInput = require("./middleware/sanitize");
const notFound = require("./middleware/notFound");
const errorHandler = require("./middleware/errorHandler");
const logger = require("./utils/logger");

const app = express();

// Request logging
// Registered first so that EVERY request is logged, including requests
// rejected by the rate limiter (HTTP 429). The entry is written when the
// response finishes, so it can include the status code and duration.
app.use((req, res, next) => {
    const startedAt = Date.now();

    res.on("finish", () => {
        const level = res.statusCode >= 400 ? "warn" : "info";

        logger.log(level, `${req.method} ${req.originalUrl} ${res.statusCode}`, {
            method: req.method,
            path: req.originalUrl,
            statusCode: res.statusCode,
            durationMs: Date.now() - startedAt,
            ip: req.ip,
            userId: req.user ? req.user.id : undefined
        });
    });

    next();
});

// Security middleware
app.use(helmet());

app.use(
    cors({
        origin: process.env.CLIENT_ORIGIN
    })
);

app.use(hpp());

// Global rate limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many requests. Please try again later."
    }
});

app.use(limiter);

// Limit JSON request size
app.use(express.json({ limit: "10kb" }));

// Sanitize user input
app.use(sanitizeInput);

// Authentication routes
app.use("/api/auth", authRoutes);

app.use("/api/gigs", gigRoutes);
// Booking and simulated transaction routes
app.use("/api/bookings", bookingRoutes);
// Transaction history and freelancer income routes
app.use("/api/transactions", transactionRoutes);
// Tax estimation and financial summary routes
app.use("/api/finance", financeRoutes);

// Home route
app.get("/", (req, res) => {
    res.json({
        success: true,
        message: "HustleHub API is running!"
    });
});

// Health check
app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        message: "HustleHub API is healthy!"
    });
});

// 404 handler
app.use(notFound);

// Global error handler
app.use(errorHandler);

const PORT = process.env.PORT || 5000;


// Only start the real HTTPS server when server.js
// is executed directly.
if (require.main === module) {

    // Log crashes and unhandled promise rejections before the process dies.
    process.on("unhandledRejection", (reason) => {
        logger.error("Unhandled promise rejection", {
            reason: reason instanceof Error ? reason.stack : String(reason)
        });
    });

    process.on("uncaughtException", (error) => {
        logger.error("Uncaught exception", { stack: error.stack });
        // Give Winston a moment to flush to disk, then exit.
        setTimeout(() => process.exit(1), 500);
    });

    connectDB();

    const sslOptions = {
        key: fs.readFileSync(
            path.join(
                __dirname,
                process.env.SSL_KEY_PATH || "./cert/server.key"
            )
        ),

        cert: fs.readFileSync(
            path.join(
                __dirname,
                process.env.SSL_CERT_PATH || "./cert/server.crt"
            )
        )
    };

    https.createServer(sslOptions, app).listen(PORT, () => {
        logger.info(
            `HustleHub server running on https://localhost:${PORT}`
        );
    });
}


// Export Express app for Jest/Supertest
module.exports = app;