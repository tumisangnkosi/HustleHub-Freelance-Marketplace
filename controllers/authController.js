const User = require("../models/User");
const generateToken = require("../utils/generateToken");
const AppError = require("../utils/AppError");
const logger = require("../utils/logger");
const jwt = require("jsonwebtoken");
const generateRefreshToken = require("../utils/generateRefreshToken");
const hashRefreshToken = require("../utils/hashRefreshToken");


const register = async (req, res, next) => {
    try {
        const { fullName, email, password, role } = req.body;
        const userRole = role || "freelancer";

        const existingUser = await User.findOne({ email });

        if (existingUser) {
            logger.warn("Registration rejected: email already exists", {
                email,
                ip: req.ip
            });
            return next(new AppError("An account with this email already exists.", 409));
        }

        const user = await User.create({
            fullName,
            email,
            password,
            role: userRole
        });

        // Generate access and refresh tokens.
        const token = generateToken(user);
        const refreshToken = generateRefreshToken(user);

        // Store only the hashed refresh token.
        user.refreshTokenHash = hashRefreshToken(refreshToken);
        await user.save();

        logger.info("User registered", {
            userId: user._id.toString(),
            email: user.email,
            role: user.role,
            ip: req.ip
        });

        return res.status(201).json({
            success: true,
            message: "User registered successfully.",
            data: {
                user: {
                    id: user._id,
                    fullName: user.fullName,
                    email: user.email,
                    role: user.role
                },
                token,
                refreshToken
            }
        });
    } catch (error) {
        next(error);
    }
};





const login = async (req, res, next) => {
    try {
        const { email, password } = req.body;

        if (typeof email !== "string" || typeof password !== "string") {
            return next(new AppError("Invalid email or password.", 401));
        }

        const user = await User.findOne({ email }).select("+password");

        if (!user) {
            logger.warn("Failed login attempt", {
                email,
                reason: "unknown_email",
                ip: req.ip
            });

            return next(new AppError("Invalid email or password.", 401));
        }

        // Check whether account is locked.
        if (user.lockUntil && user.lockUntil > new Date()) {
            logger.warn("Login blocked: account locked", {
                userId: user._id.toString(),
                ip: req.ip
            });

            return next(new AppError(
                "Account temporarily locked. Try again in 15 minutes.",
                423
            ));
        }

        // Reset expired lockout.
        if (user.lockUntil && user.lockUntil <= new Date()) {
            user.failedLoginAttempts = 0;
            user.lockUntil = null;
        }

        // Check password.
        if (!(await user.comparePassword(password))) {
            user.failedLoginAttempts += 1;

            logger.warn("Failed login attempt", {
                email,
                userId: user._id.toString(),
                reason: "invalid_password",
                ip: req.ip
            });

            if (user.failedLoginAttempts >= 5) {
                user.lockUntil = new Date(Date.now() + 15 * 60 * 1000);

                logger.warn("Account locked after five failed attempts", {
                    userId: user._id.toString(),
                    ip: req.ip
                });
            }

            await user.save();

            return next(new AppError(
                user.lockUntil
                    ? "Account temporarily locked. Try again in 15 minutes."
                    : "Invalid email or password.",
                user.lockUntil ? 423 : 401
            ));
        }

        // Reset failed login attempts.
        user.failedLoginAttempts = 0;
        user.lockUntil = null;

        // Generate both tokens.
        const token = generateToken(user);
        const refreshToken = generateRefreshToken(user);

        // Store the hashed refresh token.
        user.refreshTokenHash = hashRefreshToken(refreshToken);
        await user.save();

        logger.info("User logged in", {
            userId: user._id.toString(),
            role: user.role,
            ip: req.ip
        });

        return res.status(200).json({
            success: true,
            message: "Login successful.",
            data: {
                user: {
                    id: user._id,
                    fullName: user.fullName,
                    email: user.email,
                    role: user.role
                },
                token,
                refreshToken
            }
        });

    } catch (error) {
        next(error);
    }
};


const refresh = async (req, res, next) => {
    try {
        const { refreshToken } = req.body;

        if (typeof refreshToken !== "string" || !refreshToken) {
            return next(new AppError("Refresh token is required.", 401));
        }

        let decoded;

        try {
            decoded = jwt.verify(
                refreshToken,
                process.env.JWT_REFRESH_SECRET,
                {
                    issuer: process.env.JWT_ISSUER || "hustlehub-api",
                    audience: "hustlehub-refresh"
                }
            );
        } catch (error) {
            return next(new AppError("Invalid or expired refresh token.", 401));
        }

        if (decoded.type !== "refresh" || !decoded.id) {
            return next(new AppError("Invalid refresh token.", 401));
        }

        const user = await User.findById(decoded.id).select("+refreshTokenHash");

        if (
            !user ||
            !user.refreshTokenHash ||
            user.refreshTokenHash !== hashRefreshToken(refreshToken)
        ) {
            return next(new AppError("Refresh token has been revoked or is invalid.", 401));
        }

        // Generate new tokens.
        const newAccessToken = generateToken(user);
        const newRefreshToken = generateRefreshToken(user);

        // Rotate the refresh token.
        user.refreshTokenHash = hashRefreshToken(newRefreshToken);
        await user.save();

        logger.info("Refresh token rotated", {
            userId: user._id.toString(),
            ip: req.ip
        });

        return res.status(200).json({
            success: true,
            message: "Tokens refreshed successfully.",
            data: {
                token: newAccessToken,
                refreshToken: newRefreshToken
            }
        });

    } catch (error) {
        next(error);
    }
};


const getProfile = async (req, res, next) => {
    try {
        const user = await User.findById(req.user.id);

        if (!user) {
            return next(new AppError("User not found.", 404));
        }

        return res.status(200).json({
            success: true,
            data: {
                user: {
                    id: user._id,
                    fullName: user.fullName,
                    email: user.email,
                    role: user.role
                }
            }
        });

    } catch (error) {
        next(error);
    }
};


const logout = async (req, res, next) => {
    try {
        const user = await User.findById(req.user.id).select("+refreshTokenHash");

        if (user) {
            user.refreshTokenHash = null;
            await user.save();
        }

        return res.status(200).json({
            success: true,
            message: "Logged out successfully."
        });

    } catch (error) {
        next(error);
    }
};

module.exports = { register, login, refresh, logout, getProfile };