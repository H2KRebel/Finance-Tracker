import { Router } from "express";
import { Budget } from "../models/Budget.js";

export const budgetRouter = Router();

budgetRouter.get("/", async (req, res, next) => {
  try {
    const { period } = req.query;
    const filter = { userId: req.userId };
    if (period && /^\d{4}-\d{2}$/.test(String(period))) filter.period = period;
    const items = await Budget.find(filter).sort({ period: -1, category: 1 }).lean();
    res.json(items);
  } catch (e) {
    next(e);
  }
});

budgetRouter.post("/", async (req, res, next) => {
  try {
    const { period, category, limit } = req.body;
    if (!period || !/^\d{4}-\d{2}$/.test(String(period))) {
      return res.status(400).json({ error: "period must be YYYY-MM" });
    }
    if (!category || String(category).trim() === "") {
      return res.status(400).json({ error: "category is required" });
    }
    const doc = await Budget.findOneAndUpdate(
      { userId: req.userId, period, category: String(category).trim() },
      { userId: req.userId, limit: Number(limit) },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );
    res.status(201).json(doc);
  } catch (e) {
    next(e);
  }
});

budgetRouter.patch("/:id", async (req, res, next) => {
  try {
    const updates = {};
    if (req.body.period != null) updates.period = String(req.body.period);
    if (req.body.category != null) updates.category = String(req.body.category).trim();
    if (req.body.limit != null) updates.limit = Number(req.body.limit);

    const doc = await Budget.findOneAndUpdate({ _id: req.params.id, userId: req.userId }, updates, {
      new: true,
      runValidators: true,
    });
    if (!doc) return res.status(404).json({ error: "Not found" });
    res.json(doc);
  } catch (e) {
    next(e);
  }
});

budgetRouter.delete("/:id", async (req, res, next) => {
  try {
    const r = await Budget.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!r) return res.status(404).json({ error: "Not found" });
    res.status(204).end();
  } catch (e) {
    next(e);
  }
});
