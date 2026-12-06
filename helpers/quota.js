// helpers/quota.js
const User = require("../models/user.model");
const { getPlanConfig, getCurrentCycleKey } = require("../config/plans");

/**
 * Ensures user's usage counter matches the current YYYY-MM cycle,
 * then atomically increments urlCount if under the plan's monthly limit.
 * Returns { allowed, plan, usage, limit, remaining }
 */
async function consumeUrlQuota(userId) {
    const cycle = getCurrentCycleKey();
    const userDoc = await User.findById(userId).select("plan usage");

    if (!userDoc) {
        return { allowed: false, reason: "User not found" };
    }

    const plan = getPlanConfig(userDoc.plan);

    // Reset counter automatically when a new month starts
    if (!userDoc.usage || userDoc.usage.cycle !== cycle) {
        await User.updateOne(
            { _id: userId },
            { $set: { "usage.cycle": cycle, "usage.urlCount": 0 } }
        );
    }

    // Unlimited plan (e.g., team)
    if (plan.monthlyUrlLimit === null) {
        const updated = await User.findByIdAndUpdate(
            userId,
            {
                $set: { "usage.cycle": cycle },
                $inc: { "usage.urlCount": 1 },
            },
            { returnDocument: "after" }
        ).select("usage");

        return {
            allowed: true,
            plan: plan.id,
            usage: updated.usage.urlCount,
            limit: null,
            remaining: null,
        };
    }

    // Atomic conditional increment to prevent race conditions
    const updated = await User.findOneAndUpdate(
        {
            _id: userId,
            "usage.cycle": cycle,
            "usage.urlCount": { $lt: plan.monthlyUrlLimit },
        },
        {
            $inc: { "usage.urlCount": 1 },
        },
        { returnDocument: "after" }
    ).select("usage");

    if (!updated) {
        const currentCount =
            userDoc.usage?.cycle === cycle ? userDoc.usage.urlCount : 0;
        return {
            allowed: false,
            plan: plan.id,
            usage: currentCount,
            limit: plan.monthlyUrlLimit,
            remaining: Math.max(0, plan.monthlyUrlLimit - currentCount),
        };
    }

    return {
        allowed: true,
        plan: plan.id,
        usage: updated.usage.urlCount,
        limit: plan.monthlyUrlLimit,
        remaining: Math.max(0, plan.monthlyUrlLimit - updated.usage.urlCount),
    };
}

module.exports = { consumeUrlQuota };