// routes/note.routes.js
const express = require("express");
const authMiddleware = require("../middlewares/auth.js");
const noteController = require("../controllers/note.controller.js");

const router = express.Router();

router.get("/", authMiddleware, noteController.getMyNotes);
router.post("/", authMiddleware, noteController.createNote);
router.get("/:id", authMiddleware, noteController.getNoteById);
router.put("/:id", authMiddleware, noteController.updateNote);
router.delete("/:id", authMiddleware, noteController.deleteNote);

module.exports = router;