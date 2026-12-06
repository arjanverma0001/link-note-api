require('dotenv').config();
const express = require('express');
const cookieParser = require('cookie-parser');

const authRoutes = require('./routes/auth.routes.js');
const userRoutes = require('./routes/user.routes.js');
const urlRoutes = require('./routes/url.routes.js');
const noteRoutes = require("./routes/note.routes.js");

const { redirectUrl } = require("./controllers/url.controller.js");

const connectDB = require('./connect.js');
const cors = require('cors');
const authMiddleware = require('./middlewares/auth.js');

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json({ limit: "512kb" }));
app.use(cookieParser());

// Routes Declaration
const API_PREFIX = '/api';
app.use(`${API_PREFIX}/auth`, authRoutes);
app.use(`${API_PREFIX}/`, authMiddleware, userRoutes);
app.use(`${API_PREFIX}/url`, urlRoutes);
app.use(`${API_PREFIX}/notes`, noteRoutes);
// should be last in the routes so other routes won't collide with GET /:shortUrl
app.get("/:shortUrl", redirectUrl);

const startServer = async () => {
    await connectDB().then(()=> app.listen(PORT)).catch(()=> exit(1));
}

startServer();