require("dotenv").config();

const express = require("express");
const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");

const app = express();

connectDB();

app.use(express.json());

app.use("/api/auth", authRoutes);

app.get("/", (req, res) => {
    res.json({
        success: true,
        message: "HustleHub API is running!"
    });
});

app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        message: "HustleHub API is healthy!"
    });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(
        `HustleHub server running on http://localhost:${PORT}`
    );
});