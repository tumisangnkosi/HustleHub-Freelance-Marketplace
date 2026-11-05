const User = require("../models/User");
const generateToken = require("../utils/generateToken");
const AppError = require("../utils/AppError");
const logger = require("../utils/logger");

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

        const token = generateToken(user);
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
                user: { id: user._id, fullName: user.fullName, email: user.email, role: user.role },
                token
            }
        });
    } catch (error) {
        next(error);
    }
};

const login = async (req, res, next) => {
    try {
        const { email, password } = req.body;

        const user = await User.findOne({ email }).select("+password");

        // Log WHY the login failed (for the security team), but always send
        // the same generic message to the client so attackers learn nothing.
        if (!user) {
            logger.warn("Failed login attempt", {
                email,
                reason: "unknown_email",
                ip: req.ip
            });
            return next(new AppError("Invalid email or password.", 401));
        }

        if (!(await user.comparePassword(password))) {
            logger.warn("Failed login attempt", {
                email,
                userId: user._id.toString(),
                reason: "invalid_password",
                ip: req.ip
            });
            return next(new AppError("Invalid email or password.", 401));
        }

        const token = generateToken(user);
        logger.info("User logged in", {
            userId: user._id.toString(),
            role: user.role,
            ip: req.ip
        });

        return res.status(200).json({
            success: true,
            message: "Login successful.",
            data: {
                user: { id: user._id, fullName: user.fullName, email: user.email, role: user.role },
                token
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
            data: { user: { id: user._id, fullName: user.fullName, email: user.email, role: user.role } }
        });
    } catch (error) {
        next(error);
    }
};

module.exports = { register, login, getProfile };