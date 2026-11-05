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
const sanitizeInput = require("./middleware/sanitize");
const notFound = require("./middleware/notFound");
const errorHandler = require("./middleware/errorHandler");
const logger = require("./utils/logger");

const app = express();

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

// Request logging
app.use((req, res, next) => {
    logger.info(`${req.method} ${req.originalUrl}`);
    next();
});

// Authentication routes
app.use("/api/auth", authRoutes);

// Gig routes

app.use("/api/gigs", gigRoutes);
// Booking and simulated transaction routes
app.use("/api/bookings", bookingRoutes);
// Transaction history and freelancer income routes
app.use("/api/transactions", transactionRoutes);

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