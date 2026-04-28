import { Router } from "express";
import mongoose from "mongoose";
import { Transaction } from "../models/Transaction.js";
import { Budget } from "../models/Budget.js";

export const analyticsRouter = Router();

analyticsRouter.get("/summary", async (req, res, next) => {
  try {
    const { from, to } = req.query;
    const userId = new mongoose.Types.ObjectId(req.userId);
    const match = { userId };
    if (from || to) {
      match.date = {};
      if (from) match.date.$gte = new Date(from);
      if (to) {
        const end = new Date(to);
        end.setHours(23, 59, 59, 999);
        match.date.$lte = end;
      }
    }

    const [totals, byCategory, byMonth] = await Promise.all([
      Transaction.aggregate([
        { $match: match },
        {
          $group: {
            _id: "$type",
            total: { $sum: "$amount" },
            count: { $sum: 1 },
          },
        },
      ]),
      Transaction.aggregate([
        { $match: { ...match, type: "expense" } },
        {
          $group: {
            _id: "$category",
            total: { $sum: "$amount" },
            count: { $sum: 1 },
          },
        },
        { $sort: { total: -1 } },
      ]),
      Transaction.aggregate([
        { $match: match },
        {
          $group: {
            _id: {
              ym: {
                $dateToString: { format: "%Y-%m", date: "$date" },
              },
              type: "$type",
            },
            total: { $sum: "$amount" },
          },
        },
        { $sort: { "_id.ym": 1 } },
      ]),
    ]);

    const income = totals.find((t) => t._id === "income")?.total ?? 0;
    const expense = totals.find((t) => t._id === "expense")?.total ?? 0;

    res.json({
      range: { from: from || null, to: to || null },
      income,
      expense,
      net: income - expense,
      byCategory,
      byMonth,
    });
  } catch (e) {
    next(e);
  }
});

analyticsRouter.get("/budget-vs-actual", async (req, res, next) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.userId);
    const period = String(req.query.period || "");
    if (!/^\d{4}-\d{2}$/.test(period)) {
      return res.status(400).json({ error: "Query 'period' must be YYYY-MM" });
    }

    const [y, m] = period.split("-").map(Number);
    const start = new Date(y, m - 1, 1);
    const end = new Date(y, m, 0, 23, 59, 59, 999);

    const [budgets, spent] = await Promise.all([
      Budget.find({ userId, period }).lean(),
      Transaction.aggregate([
        {
          $match: {
            userId,
            type: "expense",
            date: { $gte: start, $lte: end },
          },
        },
        {
          $group: {
            _id: "$category",
            spent: { $sum: "$amount" },
          },
        },
      ]),
    ]);

    const spentMap = Object.fromEntries(spent.map((s) => [s._id, s.spent]));

    const rows = budgets.map((b) => ({
      category: b.category,
      limit: b.limit,
      spent: spentMap[b.category] ?? 0,
      remaining: b.limit - (spentMap[b.category] ?? 0),
      percentUsed:
        b.limit > 0 ? Math.round(((spentMap[b.category] ?? 0) / b.limit) * 1000) / 10 : null,
    }));

    const uncategorizedSpent = Object.entries(spentMap)
      .filter(([cat]) => !budgets.some((b) => b.category === cat))
      .reduce((acc, [, v]) => acc + v, 0);

    res.json({ period, rows, uncategorizedSpent });
  } catch (e) {
    next(e);
  }
});

analyticsRouter.get("/trends", async (req, res, next) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.userId);
    const months = Math.min(24, Math.max(1, parseInt(req.query.months, 10) || 12));
    const start = new Date();
    start.setMonth(start.getMonth() - (months - 1));
    start.setDate(1);
    start.setHours(0, 0, 0, 0);

    const pipeline = [
      { $match: { userId, date: { $gte: start } } },
      {
        $facet: {
          expenseByMonth: [
            { $match: { type: "expense" } },
            {
              $group: {
                _id: { $dateToString: { format: "%Y-%m", date: "$date" } },
                total: { $sum: "$amount" },
              },
            },
            { $sort: { _id: 1 } },
          ],
          incomeByMonth: [
            { $match: { type: "income" } },
            {
              $group: {
                _id: { $dateToString: { format: "%Y-%m", date: "$date" } },
                total: { $sum: "$amount" },
              },
            },
            { $sort: { _id: 1 } },
          ],
          topCategories: [
            { $match: { type: "expense" } },
            {
              $group: {
                _id: "$category",
                total: { $sum: "$amount" },
              },
            },
            { $sort: { total: -1 } },
            { $limit: 8 },
          ],
        },
      },
    ];

    const [result] = await Transaction.aggregate(pipeline);
    res.json(result);
  } catch (e) {
    next(e);
  }
});
