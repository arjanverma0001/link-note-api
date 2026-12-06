const express = require("express");
const authMiddleware = require("../middlewares/auth.js");
const urlController = require("../controllers/url.controller");

const router = express.Router();

// Protected user URL routes
router.post("/", authMiddleware, urlController.shortenUrl);
router.get("/my", authMiddleware, urlController.getMyUrls);
router.get("/analytics", authMiddleware, urlController.getAnalytics);

module.exports = router;