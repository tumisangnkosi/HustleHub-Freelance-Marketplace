require("dotenv").config();

const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const hpp = require("hpp");
const rateLimit = require("express-rate-limit");
const https = require('https');      
const fs = require('fs');               
const path = require('path');        

const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const sanitizeInput = require("./middleware/sanitize");
const notFound = require("./middleware/notFound");
const errorHandler = require("./middleware/errorHandler");
const logger = require("./utils/logger");

const app = express();

connectDB();

// Security middleware
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_ORIGIN }));
app.use(hpp());

// Rate limiting on all routes (tighten further on /auth if you want)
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

app.use(express.json({ limit: "10kb" })); // caps body size against payload abuse
app.use(sanitizeInput);


// Simple request logging
app.use((req, res, next) => {
    logger.info(`${req.method} ${req.originalUrl}`);
    next();
});

app.use("/api/auth", authRoutes);

app.get("/", (req, res) => {
    res.json({ success: true, message: "HustleHub API is running!" });
});

app.get("/api/health", (req, res) => {
    res.json({ success: true, message: "HustleHub API is healthy!" });
});

// 404 + global error handler — must be last, in this order
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

// ✅ STEP 5c & 5d: SSL Certificate Configuration (REPLACED app.listen)
const sslOptions = {
    key: fs.readFileSync(path.join(__dirname, process.env.SSL_KEY_PATH || './cert/server.key')),
    cert: fs.readFileSync(path.join(__dirname, process.env.SSL_CERT_PATH || './cert/server.crt'))
};

// Create HTTPS server
https.createServer(sslOptions, app).listen(PORT, () => {
    logger.info(`HustleHub server running on https://localhost:${PORT}`);
});