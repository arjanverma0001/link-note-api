const mongoose = require("mongoose");

const noteSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true,
            default: "Untitled Note",
            maxlength: 200,
        },
        content: {
            type: [mongoose.Schema.Types.Mixed],
            default: [],
        },
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true,
        },
    },
    { timestamps: true }
);

noteSchema.index({ createdBy: 1, updatedAt: -1 });

const Note = mongoose.model("Note", noteSchema);

module.exports = Note;