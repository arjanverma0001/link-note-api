const COOKIE_OPTIONS = {
    httpOnly: true,
    sameSite: 'lax', // Use 'none' with secure: true for cross-site cookies
    secure: process.env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
}
exports.COOKIE_OPTIONS = COOKIE_OPTIONS;

exports.sendAuthCookie = (res, token) => {
    res.cookie('token', token, COOKIE_OPTIONS);
}