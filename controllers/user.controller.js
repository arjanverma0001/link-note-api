const User = require("../models/user.model.js");
const { logError } = require("../utils/logger.js");

exports.getUserData = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?._id;
    if (!userId) {
      return res.status(401).json({
        status: false,
        error: "Unauthorized",
      });
    }

    const user = await User.findById(userId).select("name email");
    if (!user) {
      return res.status(404).json({
        status: false,
        error: "User not found",
      });
    }

    return res.status(200).json({ user });
  } catch (err) {
    logError(err, {
      route: req.originalUrl,
      method: req.method,
      userId: req.user?.id || req.user?._id,
    });

    return res.status(500).json({
      status: false,
      error: "Internal Server Error",
    });
  }
};
