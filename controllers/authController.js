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
            return next(new AppError("An account with this email already exists.", 409));
        }

        const user = await User.create({
            fullName,
            email,
            password,
            role: userRole
        });

        const token = generateToken(user);
        logger.info("User registered", { userId: user._id, email: user.email });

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

        if (!user || !(await user.comparePassword(password))) {
            logger.warn("Failed login attempt", { email });
            return next(new AppError("Invalid email or password.", 401));
        }

        const token = generateToken(user);
        logger.info("User logged in", { userId: user._id });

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