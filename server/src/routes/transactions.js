import { Router } from "express";
import { Transaction } from "../models/Transaction.js";

export const transactionRouter = Router();

transactionRouter.get("/", async (req, res, next) => {
  try {
    const {
      from,
      to,
      category,
      type,
      page = "1",
      limit = "50",
      sort = "date",
      order = "desc",
    } = req.query;

    const filter = { userId: req.userId };
    if (from || to) {
      filter.date = {};
      if (from) filter.date.$gte = new Date(from);
      if (to) {
        const end = new Date(to);
        end.setHours(23, 59, 59, 999);
        filter.date.$lte = end;
      }
    }
    if (category) filter.category = new RegExp(`^${escapeRegex(String(category))}$`, "i");
    if (type === "expense" || type === "income") filter.type = type;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(200, Math.max(1, parseInt(limit, 10) || 50));
    const sortField = ["date", "amount", "category", "createdAt"].includes(sort) ? sort : "date";
    const sortOrder = order === "asc" ? 1 : -1;

    const [items, total] = await Promise.all([
      Transaction.find(filter)
        .sort({ [sortField]: sortOrder })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .lean(),
      Transaction.countDocuments(filter),
    ]);

    res.json({
      items,
      total,
      page: pageNum,
      limit: limitNum,
    });
  } catch (e) {
    next(e);
  }
});

transactionRouter.get("/categories", async (req, res, next) => {
  try {
    const cats = await Transaction.distinct("category", { userId: req.userId });
    res.json(cats.sort((a, b) => a.localeCompare(b)));
  } catch (e) {
    next(e);
  }
});

transactionRouter.post("/", async (req, res, next) => {
  try {
    const body = req.body;
    const doc = await Transaction.create({
      userId: req.userId,
      date: new Date(body.date),
      amount: Number(body.amount),
      category: String(body.category || "Uncategorized").trim(),
      description: String(body.description ?? ""),
      type: body.type === "income" ? "income" : "expense",
    });
    res.status(201).json(doc);
  } catch (e) {
    next(e);
  }
});

transactionRouter.patch("/:id", async (req, res, next) => {
  try {
    const updates = {};
    if (req.body.date != null) updates.date = new Date(req.body.date);
    if (req.body.amount != null) updates.amount = Number(req.body.amount);
    if (req.body.category != null) updates.category = String(req.body.category).trim();
    if (req.body.description != null) updates.description = String(req.body.description);
    if (req.body.type === "expense" || req.body.type === "income") updates.type = req.body.type;

    const doc = await Transaction.findOneAndUpdate({ _id: req.params.id, userId: req.userId }, updates, {
      new: true,
      runValidators: true,
    });
    if (!doc) return res.status(404).json({ error: "Not found" });
    res.json(doc);
  } catch (e) {
    next(e);
  }
});

transactionRouter.delete("/:id", async (req, res, next) => {
  try {
    const r = await Transaction.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!r) return res.status(404).json({ error: "Not found" });
    res.status(204).end();
  } catch (e) {
    next(e);
  }
});

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
