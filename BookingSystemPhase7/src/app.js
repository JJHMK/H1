import express from "express";
import resourcesRouter from "./routes/resources.routes.js";
import reservationsRouter from "./routes/reservations.routes.js";
import authRoutes from "./routes/auth.routes.js";
import path from "path";
import { fileURLToPath } from "url";
import pool from "./db/pool.js"; // Needed for seeding

// IMPORT YOUR AUTH MIDDLEWARE:
import { requireAuth } from "../middleware/auth.middleware.js"; 

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// --- Middleware ---
app.use(express.json()); 

// Serve everything in ./public as static assets
const publicDir = path.join(__dirname, "..", "public");
app.use(express.static(publicDir));

// --- Database Seeder (Creates Resource ID 1 if missing) ---
async function seedDatabase() {
  try {
    const res = await pool.query("SELECT * FROM resources LIMIT 1");
    if (res.rows.length === 0) {
      console.log("--- SEEDING: Empty database detected. Adding Resource ID 1 ---");
      await pool.query(
  "INSERT INTO resources (name, description) VALUES ($1, $2)",
  ["Test Resource", "Auto-generated for Phase 7 testing"]
);
      console.log("--- SEEDING: Resource ID 1 created successfully! ---");
    }
  } catch (err) {
    console.error("Seeding failed:", err.message);
  }
}
seedDatabase();

// --- Views (HTML pages) ---
app.get("/", (req, res) => {
  res.sendFile(path.join(publicDir, "index.html"));
});

// PROTECTED ROUTES: Using src/views folder
app.get("/resources", requireAuth, (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'resources.html'));
});

app.get("/reservations", requireAuth, (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'reservations.html'));
});

app.get("/login", (req, res) => {
  res.sendFile(path.join(publicDir, "login.html"));
});

app.get("/register", (req, res) => {
  res.sendFile(path.join(publicDir, "register.html"));
});

// API routes
app.use("/api/resources", resourcesRouter);
app.use("/api/reservations", reservationsRouter);
app.use("/api/auth", authRoutes);

// API 404
app.use("/api", (req, res) => {
  return res.status(404).json({
    ok: false,
    error: "Not found",
    path: req.originalUrl,
  });
});

// Frontend 404
app.use((req, res) => {
  return res.status(404).send("404 - Page not found");
});

// Central error handler
app.use((err, req, res, next) => {
  console.error("Unhandled error:", err);
  if (res.headersSent) return next(err);
  return res.status(500).json({
    ok: false,
    error: "Internal server error",
  });
});

export default app;