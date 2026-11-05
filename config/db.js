const mongoose = require("mongoose");
const logger = require("../utils/logger");

const connectDB = async () => {
    try {
        const connection = await mongoose.connect(
            process.env.MONGO_URI
        );

        logger.info("MongoDB connected", {
            host: connection.connection.host
        });

    } catch (error) {
        logger.error("MongoDB connection failed", {
            message: error.message
        });

        // Give Winston a moment to flush to disk, then exit.
        setTimeout(() => process.exit(1), 500);
    }
};

module.exports = connectDB;