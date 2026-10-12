
const mongoose = require("mongoose");

const transactionSchema = new mongoose.Schema(
    {
        booking: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Booking",
            required: true,
            unique: true
        },

        client: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },

        freelancer: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },

        amount: {
            type: Number,
            required: true,
            min: 1
        },

        status: {
            type: String,
            enum: ["completed", "refunded"],
            default: "completed"
        },

        paymentMethod: {
            type: String,
            enum: ["simulated"],
            default: "simulated",
            immutable: true
        }
    },
    {
        timestamps: true
    }
);

transactionSchema.index({
    freelancer: 1,
    createdAt: -1
});

module.exports = mongoose.model(
    "Transaction",
    transactionSchema
);
