const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });
const express = require("express");
const cors = require("cors");
const compression = require("compression");
const connectDB = require("./config/db");

// Import Routes
const authRoutes = require("./Routes/authRoutes");
const storyRoutes = require("./Routes/storyRoutes");
const sessionRoutes = require("./Routes/sessionRoutes");
const pitchRoutes = require("./Routes/pitchRoutes");
const userRoutes = require("./Routes/userRoutes");
const reviewRoutes = require("./Routes/reviewRoutes");
const commentRoutes = require("./Routes/commentRoutes");

const app = express();

// Global Middlewares
app.use(compression({ threshold: 1024 }));
app.use(cors({
    origin: "*",
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    exposedHeaders: ["X-Response-Time"],
    maxAge: 86400
}));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Lightweight API performance telemetry (never logs tokens, passwords, or request bodies)
app.use((req, res, next) => {
    const start = performance.now();
    const origEnd = res.end;
    res.end = function (...args) {
        const ms = Math.round(performance.now() - start);
        if (!res.headersSent) {
            res.setHeader("X-Response-Time", `${ms}ms`);
        }
        if (ms > 500) {
            console.log(`⏱️ [SLOW] ${req.method} ${req.originalUrl.split("?")[0]} ${res.statusCode} (${ms}ms)`);
        }
        return origEnd.apply(this, args);
    };
    next();
});

// Health Check Endpoints
app.get("/", (req, res) => {
    res.json({
        message: "Dynamic Story Engine API",
        status: "online",
        database: "MongoDB Atlas"
    });
});

app.get("/health", (req, res) => {
    res.json({
        status: "online",
        database: "MongoDB Atlas",
        timestamp: new Date().toISOString()
    });
});

// Mount API Routes
app.use("/", authRoutes);                 // /register, /login, /profile
app.use("/Stories", storyRoutes);         // /Stories, /Stories/:id
app.use("/StorySessions", sessionRoutes); // /StorySessions, /StorySessions/:id
app.use("/ReaderStories", pitchRoutes);   // /ReaderStories, /ReaderStories/:id
app.use("/Users", userRoutes);            // /Users, /Users/:id
app.use("/Reviews", reviewRoutes);        // /Reviews
app.use("/Comments", commentRoutes);      // /Comments

// Server Port & Startup
const http = require("http");
const PORT = process.env.PORT || 5000;

const startServer = async () => {
    await connectDB();
    const server = http.createServer({ maxHeaderSize: 1048576 }, app);
    server.listen(PORT, () => {
        console.log(`🚀 Server running on http://localhost:${PORT} (maxHeaderSize: 1MB)`);
    });
};

startServer();