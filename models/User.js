const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
    {
        fullName: {
            type: String,
            required: true,
            trim: true,
            minlength: 2,
            maxlength: 100
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
            maxlength: 150
        },

        password: {
            type: String,
            required: true,
            minlength: 8,
            select: false
        },

        failedLoginAttempts: {
    type: Number,
    default: 0
},

lockUntil: {
    type: Date,
    default: null
},

refreshTokenHash: {
    type: String,
    default: null,
    select: false
},
  role: {
            type: String,
            enum: ["client", "freelancer"],
            default: "freelancer"
        }
    },
    {
        timestamps: true
    }
);

// Hash password before saving
userSchema.pre("save", async function () {

    // Don't hash the password again
    // if the password hasn't changed
    if (!this.isModified("password")) {
        return;
    }

    // Generate salt
    const salt = await bcrypt.genSalt(12);

    // Hash password
    this.password = await bcrypt.hash(
        this.password,
        salt
    );
});

// Compare entered password with hashed password
userSchema.methods.comparePassword =
    async function (enteredPassword) {

        return bcrypt.compare(
            enteredPassword,
            this.password
        );
    };

module.exports = mongoose.model(
    "User",
    userSchema
);