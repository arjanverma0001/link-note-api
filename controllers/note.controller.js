const mongoose = require("mongoose");
const Note = require("../models/note.model");
const User = require("../models/user.model");
const { getPlanConfig } = require("../config/plans");

const MAX_TITLE_LENGTH = 200;
const MAX_BLOCKS = 500;
const MAX_CONTENT_BYTES = 250 * 1024;

function validateAndLimitContent(content) {
    if (!Array.isArray(content)) {
        return {
            ok: false,
            status: 400,
            error: "Note content must be an array of blocks.",
        };
    }

    if (content.length > MAX_BLOCKS) {
        return {
            ok: false,
            status: 400,
            error: `Note content exceeds the maximum limit of ${MAX_BLOCKS} blocks.`,
        };
    }

    const hasInvalidBlock = content.some(
        (block) => !block || typeof block !== "object" || Array.isArray(block)
    );
    if (hasInvalidBlock) {
        return {
            ok: false,
            status: 400,
            error: "Note content contains invalid block items.",
        };
    }

    const serialized = JSON.stringify(content);
    const byteLength = Buffer.byteLength(serialized, "utf8");
    if (byteLength > MAX_CONTENT_BYTES) {
        return {
            ok: false,
            status: 413,
            error: `Note content size (${Math.ceil(byteLength / 1024)} KB) exceeds the ${Math.floor(MAX_CONTENT_BYTES / 1024)} KB limit.`,
        };
    }

    return {
        ok: true,
        value: content,
        byteLength,
    };
}

function normalizeTitle(title) {
    if (typeof title !== "string") return "Untitled Note";
    const trimmed = title.trim().slice(0, MAX_TITLE_LENGTH);
    return trimmed || "Untitled Note";
}

function buildQuotaPayload(plan, used) {
    return {
        plan: plan.id,
        used,
        limit: plan.noteLimit,
        remaining: plan.noteLimit === null ? null : Math.max(0, plan.noteLimit - used),
    };
}

exports.createNote = async (req, res) => {
    const { title, content = [] } = req.body || {};

    const contentCheck = validateAndLimitContent(content);
    if (!contentCheck.ok) {
        return res.status(contentCheck.status).json({
            status: false,
            error: contentCheck.error,
        });
    }

    try {
        const user = await User.findById(req.user.id).select("plan");
        if (!user) {
            return res.status(401).json({
                status: false,
                error: "User not found.",
            });
        }

        const plan = getPlanConfig(user.plan);
        const currentCount = await Note.countDocuments({ createdBy: req.user.id });

        if (plan.noteLimit !== null && currentCount >= plan.noteLimit) {
            return res.status(429).json({
                status: false,
                error: `Note limit reached for the ${plan.name} plan (${currentCount}/${plan.noteLimit}). Delete an existing note or upgrade your plan.`,
                quota: buildQuotaPayload(plan, currentCount),
            });
        }

        // Re-check right before insert to narrow concurrent creation race window
        if (plan.noteLimit !== null) {
            const latestCount = await Note.countDocuments({ createdBy: req.user.id });
            if (latestCount >= plan.noteLimit) {
                return res.status(429).json({
                    status: false,
                    error: `Note limit reached for the ${plan.name} plan (${latestCount}/${plan.noteLimit}). Delete an existing note or upgrade your plan.`,
                    quota: buildQuotaPayload(plan, latestCount),
                });
            }
        }

        const note = await Note.create({
            title: normalizeTitle(title),
            content: contentCheck.value,
            createdBy: req.user.id,
        });

        const nextCount = await Note.countDocuments({ createdBy: req.user.id });

        return res.status(201).json({
            status: true,
            data: note,
            quota: buildQuotaPayload(plan, nextCount),
        });
    } catch (err) {
        console.error(err);
        return res.status(500).json({
            status: false,
            error: "Failed to create note.",
        });
    }
};

exports.getMyNotes = async (req, res) => {
    try {
        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 6));
        const skip = (page - 1) * limit;

        const [user, totalNotes, notes] = await Promise.all([
            User.findById(req.user.id).select("plan"),
            Note.countDocuments({ createdBy: req.user.id }),
            Note.find({ createdBy: req.user.id })
                .select("_id title createdAt updatedAt")
                .sort({ updatedAt: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),
        ]);

        const plan = getPlanConfig(user?.plan || "free");
        const totalPages = Math.max(1, Math.ceil(totalNotes / limit));

        return res.status(200).json({
            status: true,
            data: notes,
            pagination: {
                page,
                limit,
                totalNotes,
                totalPages,
                hasPrevPage: page > 1,
                hasNextPage: page < totalPages,
            },
            quota: {
                plan: plan.id,
                used: totalNotes,
                limit: plan.noteLimit,
                remaining:
                    plan.noteLimit === null ? null : Math.max(0, plan.noteLimit - totalNotes),
            },
        });
    } catch (err) {
        console.error(err);
        return res.status(500).json({
            status: false,
            error: "Failed to fetch notes.",
        });
    }
};

exports.getNoteById = async (req, res) => {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({
            status: false,
            error: "Invalid note ID.",
        });
    }

    try {
        const note = await Note.findOne({ _id: id, createdBy: req.user.id });

        if (!note) {
            return res.status(404).json({
                status: false,
                error: "Note not found.",
            });
        }

        return res.status(200).json({
            status: true,
            data: note,
        });
    } catch (err) {
        console.error(err);
        return res.status(500).json({
            status: false,
            error: "Failed to load note.",
        });
    }
};

exports.updateNote = async (req, res) => {
    const { id } = req.params;
    const { title, content } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({
            status: false,
            error: "Invalid note ID.",
        });
    }

    try {
        const updates = {};

        if (title !== undefined) {
            updates.title = normalizeTitle(title);
        }

        if (content !== undefined) {
            const contentCheck = validateAndLimitContent(content);
            if (!contentCheck.ok) {
                return res.status(contentCheck.status).json({
                    status: false,
                    error: contentCheck.error,
                });
            }
            updates.content = contentCheck.value;
        }

        const updated = await Note.findOneAndUpdate(
            { _id: id, createdBy: req.user.id },
            { $set: updates },
            { returnDocument: "after" }
        );

        if (!updated) {
            return res.status(404).json({
                status: false,
                error: "Note not found.",
            });
        }

        return res.status(200).json({
            status: true,
            data: updated,
        });
    } catch (err) {
        console.error(err);
        return res.status(500).json({
            status: false,
            error: "Failed to update note.",
        });
    }
};

exports.deleteNote = async (req, res) => {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({
            status: false,
            error: "Invalid note ID.",
        });
    }

    try {
        const deleted = await Note.findOneAndDelete({
            _id: id,
            createdBy: req.user.id,
        });

        if (!deleted) {
            return res.status(404).json({
                status: false,
                error: "Note not found.",
            });
        }

        return res.status(200).json({
            status: true,
            message: "Note deleted successfully.",
        });
    } catch (err) {
        console.error(err);
        return res.status(500).json({
            status: false,
            error: "Failed to delete note.",
        });
    }
};