const mongoose = require('mongoose');

const urlSchema = new mongoose.Schema(
    {
        shortUrl: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            index: true,
        },
        originalUrl: {
            type: String,
            required: [true, "Original Url is Required."],
            trim: true,
        },
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true,
        },
        visitHistory: [
            {
                timestamp: {
                    type: Date,
                    default: Date.now,
                },
            },
        ],
    },
    { timestamps: true }
);

urlSchema.index({ createdBy: 1, createdAt: -1 });

const Url = mongoose.model("Url", urlSchema);

module.exports = Url;