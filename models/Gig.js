const mongoose = require("mongoose");

const gigSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true,
            minlength: 3,
            maxlength: 120
        },

        description: {
            type: String,
            required: true,
            trim: true,
            minlength: 20,
            maxlength: 2000
        },

        category: {
            type: String,
            required: true,
            enum: [
                "Web Development",
                "Mobile Development",
                "Graphic Design",
                "Writing",
                "Digital Marketing",
                "Data & Analytics",
                "Other"
            ]
        },

        price: {
            type: Number,
            required: true,
            min: 1,
            max: 1_000_000
        },

        deliveryDays: {
            type: Number,
            required: true,
            min: 1,
            max: 365
        },

        // The freelancer who owns this gig.
        // Populated for browsing, but always required.
        freelancer: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },

        // Optional cover image URL (no file uploads in Part 2)
        imageUrl: {
            type: String,
            trim: true,
            default: "",
            maxlength: 500
        }
    },
    {
        timestamps: true
    }
);

// Text index to support future search
gigSchema.index({ title: "text", description: "text" });

module.exports = mongoose.model("Gig", gigSchema);