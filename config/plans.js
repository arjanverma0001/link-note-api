const PLANS = {
    free: {
        id: "free",
        name: "Free",
        priceMonthly: 0,
        monthlyUrlLimit: 100,
        noteLimit: 10,
    },
    creator: {
        id: "creator",
        name: "Creator",
        priceMonthly: 12,
        monthlyUrlLimit: 10000,
        noteLimit: 50,
    },
    team: {
        id: "team",
        name: "Team",
        priceMonthly: 39,
        monthlyUrlLimit: null, // unlimited
        noteLimit: null,       // unlimited
    },
};

function getPlanConfig(planId = "free") {
    return PLANS[planId] || PLANS.free;
}

function getCurrentCycleKey(date = new Date()) {
    const year = date.getUTCFullYear();
    const month = String(date.getUTCMonth() + 1).padStart(2, "0");
    return `${year}-${month}`;
}

module.exports = {
    PLANS,
    getPlanConfig,
    getCurrentCycleKey,
};