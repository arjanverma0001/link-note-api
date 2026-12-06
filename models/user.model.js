const mongoose = require('mongoose');
const { getCurrentCycleKey } = require('../config/plans');

const refreshTokenSchema = new mongoose.Schema(
    {
        tokenHash: {
            type: String,
            required: true,
        },
        expiresAt: {
            type: Date,
            required: true,
        },
        createdAt: {
            type: Date,
            default: Date.now,
        },
    },
    { _id: false }
);

const usageSchema = new mongoose.Schema(
    {
        cycle: {
            type: String,
            default: () => getCurrentCycleKey(),
        },
        urlCount: {
            type: Number,
            default: 0,
            min: 0,
        },
    },
    { _id: false }
);

const userSchema = new mongoose.Schema({
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
    },
    password: {
        type: String,
        required: [true, "password is Required."],
    },
    name: {
        type: String,
        required: false,
        trim: true,
    },
    plan: {
        type: String,
        enum: ["free", "creator", "team"],
        default: "free",
    },
    usage: {
        type: usageSchema,
        default: () => ({ cycle: getCurrentCycleKey(), urlCount: 0 }),
    },
    refreshTokens: {
        type: [refreshTokenSchema],
        default: [],
    },
});

const User = mongoose.model("User", userSchema);

module.exports = User;