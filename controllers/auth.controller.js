const User = require("../models/user.model.js");
const bcrypt = require("bcrypt");
const { sendAuthCookie, COOKIE_OPTIONS } = require("../helpers/cookie.js");
const { hashToken, signAccessToken, signRefreshToken, verifyRefreshToken} = require("../helpers/tokens.js");
const { getPlanConfig, getCurrentCycleKey } = require("../config/plans.js");


async function issueTokenPair(user) {
    const accessToken = signAccessToken(user);
    const refreshToken = signRefreshToken(user);
    const decodedRefresh = verifyRefreshToken(refreshToken);

    const now = new Date();
    // Prune expired tokens and store the new hashed refresh token
    user.refreshTokens = (user.refreshTokens || []).filter(
        (rt) => rt.expiresAt > now
    );
    user.refreshTokens.push({
        tokenHash: hashToken(refreshToken),
        expiresAt: new Date(decodedRefresh.exp * 1000),
    });

    await user.save();

    return { accessToken, refreshToken };
}

exports.login = async (req, res) => {
    const { email, password } = req.body || {};

    if (!email || !password) {
        return res.status(400).json({
            status: false,
            error: "Please provide valid inputs",
        });
    }

    try {
        const user = await User.findOne({ email: email.toLowerCase().trim() });

        if (!user) {
            return res.status(401).json({
                status: false,
                error: "Invalid Credentials",
            });
        }

        const isPasswordCorrect = await bcrypt.compare(password, user.password);

        if (!isPasswordCorrect) {
            return res.status(401).json({
                status: false,
                error: "Invalid Credentials",
            });
        }

        const { accessToken, refreshToken } = await issueTokenPair(user);
        sendAuthCookie(res, accessToken);

        return res.status(200).json({
            status: true,
            message: "Login successful",
            accessToken,
            refreshToken,
            token: accessToken,
            user: {
                id: user._id,
                name: user.name ?? null,
                email: user.email,
            },
        });
    } catch (e) {
        console.error(e);
        return res.status(500).json({
            status: false,
            error: "Internal Server Error",
        });
    }
};

exports.register = async (req, res) => {
    const { name, email, password } = req.body || {};

    if (!email || !password) {
        return res.status(400).json({
            status: false,
            error: "Please provide email and password",
        });
    }

    try {
        const normalizedEmail = email.toLowerCase().trim();

        const existingUser = await User.findOne({ email: normalizedEmail });
        if (existingUser) {
            return res.status(409).json({
                status: false,
                error: "Email is already registered",
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const userData = {
            email: normalizedEmail,
            password: hashedPassword,
        };

        if (name && name.trim()) {
            userData.name = name.trim();
        }

        const user = await User.create(userData);
        const { accessToken, refreshToken } = await issueTokenPair(user);

        sendAuthCookie(res, accessToken);

        return res.status(201).json({
            status: true,
            message: "Registration successful",
            accessToken,
            refreshToken,
            token: accessToken,
            user: {
                id: user._id,
                name: user.name ?? null,
                email: user.email,
            },
        });
    } catch (e) {
        console.error(e);
        return res.status(500).json({
            status: false,
            error: "Internal Server Error",
        });
    }
};

exports.refresh = async (req, res) => {
    const { refreshToken } = req.body || {};

    if (!refreshToken) {
        return res.status(401).json({
            status: false,
            error: "Refresh token is required",
        });
    }

    try {
        const decoded = verifyRefreshToken(refreshToken);
        const tokenHash = hashToken(refreshToken);
        const now = new Date();

        const user = await User.findById(decoded.id);
        if (!user) {
            return res.status(401).json({
                status: false,
                error: "Invalid refresh token",
            });
        }

        const existingToken = (user.refreshTokens || []).find(
            (rt) => rt.tokenHash === tokenHash && rt.expiresAt > now
        );

        if (!existingToken) {
            return res.status(401).json({
                status: false,
                error: "Refresh token has been revoked or expired",
            });
        }

        // Rotate: remove used refresh token and issue a fresh pair
        user.refreshTokens = user.refreshTokens.filter(
            (rt) => rt.tokenHash !== tokenHash && rt.expiresAt > now
        );

        const nextAccessToken = signAccessToken(user);
        const nextRefreshToken = signRefreshToken(user);
        const nextDecoded = verifyRefreshToken(nextRefreshToken);

        user.refreshTokens.push({
            tokenHash: hashToken(nextRefreshToken),
            expiresAt: new Date(nextDecoded.exp * 1000),
        });

        await user.save();
        sendAuthCookie(res, nextAccessToken);

        return res.status(200).json({
            status: true,
            accessToken: nextAccessToken,
            refreshToken: nextRefreshToken,
        });
    } catch (e) {
        console.log({e});
        return res.status(401).json({
            status: false,
            error: "Invalid or expired refresh token",
        });
    }
};

exports.logout = async (req, res) => {
    try {
        const { refreshToken } = req.body || {};

        if (refreshToken) {
            const tokenHash = hashToken(refreshToken);
            await User.updateOne(
                { "refreshTokens.tokenHash": tokenHash },
                { $pull: { refreshTokens: { tokenHash } } }
            );
        }

        res.clearCookie("token", COOKIE_OPTIONS);

        return res.status(200).json({
            status: true,
            message: "Logged out successfully",
        });
    } catch (e) {
        console.error(e);
        return res.status(500).json({
            status: false,
            error: "Internal Server Error",
        });
    }
};

exports.getMe = async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select("name email plan usage");

        if (!user) {
            return res.status(404).json({
                status: false,
                error: "User not found",
            });
        }

        const cycle = getCurrentCycleKey();
        const plan = getPlanConfig(user.plan || "free");
        const used = user.usage?.cycle === cycle ? user.usage.urlCount : 0;

        return res.status(200).json({
            status: true,
            user: {
                id: user._id,
                name: user.name ?? null,
                email: user.email,
                plan: plan.id,
            },
            quota: {
                cycle,
                used,
                limit: plan.monthlyUrlLimit,
                remaining:
                    plan.monthlyUrlLimit === null
                        ? null
                        : Math.max(0, plan.monthlyUrlLimit - used),
            },
        });
    } catch (e) {
        console.error(e);
        return res.status(500).json({
            status: false,
            error: "Internal Server Error",
        });
    }
};