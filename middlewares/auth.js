const { verifyAccessToken } = require("../helpers/tokens");

const authMiddleware = (req, res, next) => {
    const cookieToken = req.cookies?.token;
    const authHeader = req.headers.authorization;

    let token = cookieToken;

    if (!token && authHeader && authHeader.startsWith("Bearer ")) {
        token = authHeader.split(" ")[1];
    }

    if (!token) {
        return res.status(401).json({
            status: false,
            error: "Access denied. No token provided.",
        });
    }

    try {
        const decoded = verifyAccessToken(token);
        req.user = decoded;
        return next();
    } catch (err) {
        return res.status(401).json({
            status: false,
            error: "Invalid or expired token.",
        });
    }
};

module.exports = authMiddleware;