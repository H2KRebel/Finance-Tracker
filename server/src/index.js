import "dotenv/config";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import { transactionRouter } from "./routes/transactions.js";
import { budgetRouter } from "./routes/budgets.js";
import { importRouter } from "./routes/import.js";
import { analyticsRouter } from "./routes/analytics.js";

const PORT = Number(process.env.PORT) || 3000;
const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/Finance-Tracker";
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:5173";

const app = express();
app.use(
  cors({
    origin: CLIENT_ORIGIN,
    credentials: true,
  })
);
app.use(express.json({ limit: "2mb" }));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, mongo: mongoose.connection.readyState === 1 });
});

app.use("/api/transactions", transactionRouter);
app.use("/api/budgets", budgetRouter);
app.use("/api/import", importRouter);
app.use("/api/analytics", analyticsRouter);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || "Server error" });
});

await mongoose.connect(MONGODB_URI);
app.listen(PORT, () => {
  console.log(`API http://localhost:${PORT}`);
});
