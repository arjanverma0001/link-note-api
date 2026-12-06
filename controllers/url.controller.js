const { nanoid } = require("nanoid");
const mongoose = require("mongoose");
const Url = require("../models/url.model");
const User = require("../models/user.model");
const { consumeUrlQuota } = require("../helpers/quota");
const { getPlanConfig, getCurrentCycleKey } = require("../config/plans");

function generateShortCode(length = 7) {
    return nanoid(length);
}

function isValidHttpUrl(value) {
    try {
        const parsed = new URL(value);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
    } catch {
        return false;
    }
}

exports.shortenUrl = async (req, res) => {
    const { originalUrl, customCode } = req.body || {};

    if (!originalUrl || !isValidHttpUrl(originalUrl.trim())) {
        return res.status(400).json({
            status: false,
            error: "Please provide a valid http or https URL.",
        });
    }

    const quota = await consumeUrlQuota(req.user.id);
    if (!quota.allowed) {
        return res.status(429).json({
            status: false,
            error: `Monthly URL limit reached for the ${quota.plan} plan (${quota.usage}/${quota.limit}). Upgrade your plan to generate more links.`,
            plan: quota.plan,
            usage: quota.usage,
            limit: quota.limit,
            remaining: 0,
        });
    }

    try {
        let shortUrl = customCode ? customCode.trim() : await generateShortCode(7);

        if (!customCode) {
            while (await Url.exists({ shortUrl })) {
                shortUrl = await generateShortCode(7);
            }
        }

        const created = await Url.create({
            shortUrl,
            originalUrl: originalUrl.trim(),
            createdBy: req.user.id,
        });

        return res.status(201).json({
            status: true,
            data: {
                id: created._id,
                shortUrl: created.shortUrl,
                originalUrl: created.originalUrl,
                createdAt: created.createdAt,
            },
            quota: {
                plan: quota.plan,
                usage: quota.usage,
                limit: quota.limit,
                remaining: quota.remaining,
            },
        });
    } catch (err) {
        // Roll back quota increment if creation fails
        await User.updateOne(
            { _id: req.user.id, "usage.urlCount": { $gt: 0 } },
            { $inc: { "usage.urlCount": -1 } }
        );

        if (err.code === 11000) {
            return res.status(409).json({
                status: false,
                error: "That short code is already in use.",
            });
        }

        console.error(err);
        return res.status(500).json({
            status: false,
            error: "Failed to create short URL.",
        });
    }
};

exports.getMyUrls = async (req, res) => {
    try {
        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
        const skip = (page - 1) * limit;

        const userObjectId = new mongoose.Types.ObjectId(req.user.id);

        const [urls, totalItems] = await Promise.all([
            Url.aggregate([
                { $match: { createdBy: userObjectId } },
                { $sort: { createdAt: -1 } },
                { $skip: skip },
                { $limit: limit },
                {
                    $project: {
                        _id: 1,
                        shortUrl: 1,
                        originalUrl: 1,
                        createdAt: 1,
                        totalClicks: { $size: { $ifNull: ["$visitHistory", []] } },
                        lastVisitedAt: { $max: "$visitHistory.timestamp" },
                    },
                },
            ]),
            Url.countDocuments({ createdBy: userObjectId }),
        ]);

        return res.status(200).json({
            status: true,
            data: urls,
            pagination: {
                page,
                limit,
                totalItems,
                totalPages: Math.ceil(totalItems / limit),
            },
        });
    } catch (err) {
        console.error(err);
        return res.status(500).json({
            status: false,
            error: "Failed to fetch URL history.",
        });
    }
};

exports.getAnalytics = async (req, res) => {
    try {
        const userObjectId = new mongoose.Types.ObjectId(req.user.id);
        const cycle = getCurrentCycleKey();

        const [user, stats] = await Promise.all([
            User.findById(req.user.id).select("plan usage"),
            Url.aggregate([
                { $match: { createdBy: userObjectId } },
                {
                    $facet: {
                        summary: [
                            {
                                $project: {
                                    clicks: { $size: { $ifNull: ["$visitHistory", []] } },
                                },
                            },
                            {
                                $group: {
                                    _id: null,
                                    totalUrls: { $sum: 1 },
                                    totalClicks: { $sum: "$clicks" },
                                },
                            },
                        ],
                        topUrls: [
                            {
                                $project: {
                                    shortUrl: 1,
                                    originalUrl: 1,
                                    clicks: { $size: { $ifNull: ["$visitHistory", []] } },
                                },
                            },
                            { $sort: { clicks: -1 } },
                            { $limit: 5 },
                        ],
                        dailyClicks: [
                            { $unwind: { path: "$visitHistory", preserveNullAndEmptyArrays: false } },
                            {
                                $match: {
                                    "visitHistory.timestamp": {
                                        $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
                                    },
                                },
                            },
                            {
                                $group: {
                                    _id: {
                                        $dateToString: {
                                            format: "%Y-%m-%d",
                                            date: "$visitHistory.timestamp",
                                        },
                                    },
                                    clicks: { $sum: 1 },
                                },
                            },
                            { $sort: { _id: 1 } },
                            {
                                $project: {
                                    _id: 0,
                                    date: "$_id",
                                    clicks: 1,
                                },
                            },
                        ],
                    },
                },
            ]),
        ]);

        const plan = getPlanConfig(user?.plan || "free");
        const currentUsage =
            user?.usage?.cycle === cycle ? user.usage.urlCount : 0;
        const summary = stats[0]?.summary?.[0] || { totalUrls: 0, totalClicks: 0 };

        return res.status(200).json({
            status: true,
            plan: {
                id: plan.id,
                name: plan.name,
                monthlyUrlLimit: plan.monthlyUrlLimit,
            },
            quota: {
                cycle,
                used: currentUsage,
                limit: plan.monthlyUrlLimit,
                remaining:
                    plan.monthlyUrlLimit === null
                        ? null
                        : Math.max(0, plan.monthlyUrlLimit - currentUsage),
            },
            analytics: {
                totalUrls: summary.totalUrls,
                totalClicks: summary.totalClicks,
                topUrls: stats[0]?.topUrls || [],
                dailyClicks: stats[0]?.dailyClicks || [],
            },
        });
    } catch (err) {
        console.error(err);
        return res.status(500).json({
            status: false,
            error: "Failed to load analytics.",
        });
    }
};

exports.redirectUrl = async (req, res) => {
    const { shortUrl } = req.params;

    try {
        const doc = await Url.findOneAndUpdate(
            { shortUrl },
            { $push: { visitHistory: { timestamp: new Date() } } },
            { returnDocument: "after" }
        );

        if (!doc) {
            return res.status(404).json({
                status: false,
                error: "Short URL not found.",
            });
        }

        return res.redirect(doc.originalUrl);
    } catch (err) {
        console.error(err);
        return res.status(500).json({
            status: false,
            error: "Redirect failed.",
        });
    }
};