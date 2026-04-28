import { Router } from "express";
import multer from "multer";
import { parse } from "csv-parse/sync";
import { Transaction } from "../models/Transaction.js";

export const importRouter = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

const ALIASES = {
  date: ["date", "transaction date", "posted", "when"],
  amount: ["amount", "value", "sum"],
  category: ["category", "cat"],
  description: ["description", "memo", "note", "details", "payee", "merchant"],
  txn_type: ["type", "direction"],
};

importRouter.post("/csv", upload.single("file"), async (req, res, next) => {
  try {
    if (!req.file?.buffer) {
      return res.status(400).json({ error: "Missing file field 'file'" });
    }
    const text = req.file.buffer.toString("utf8");
    const records = parse(text, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
      relax_column_count: true,
    });
    if (!records.length) {
      return res.status(400).json({ error: "CSV has no data rows" });
    }

    const columnMap = buildColumnMap(records[0]);
    const docs = [];
    const errors = [];
    for (let i = 0; i < records.length; i++) {
      try {
        const doc = rowToTransaction(records[i], columnMap, req.userId);
        if (doc) docs.push(doc);
      } catch (err) {
        errors.push({ row: i + 2, message: err.message });
      }
    }

    if (!docs.length) {
      return res.status(400).json({
        error: "No valid rows",
        hints: [
          "Include columns: date, amount, and ideally category, description, type (expense|income).",
        ],
        errors: errors.slice(0, 20),
      });
    }

    const inserted = await Transaction.insertMany(docs, { ordered: false });
    res.status(201).json({
      imported: inserted.length,
      attempted: docs.length,
      rowErrors: errors.slice(0, 50),
    });
  } catch (e) {
    next(e);
  }
});

function normKey(k) {
  return String(k).trim().toLowerCase().replace(/\s+/g, " ");
}

function buildColumnMap(firstRow) {
  const map = {};
  for (const key of Object.keys(firstRow)) {
    const n = normKey(key);
    map[n] = key;
  }
  const fieldToOriginal = {};
  for (const [field, aliases] of Object.entries(ALIASES)) {
    for (const a of aliases) {
      if (map[a]) {
        fieldToOriginal[field] = map[a];
        break;
      }
    }
  }
  if (map.date) fieldToOriginal.date = map.date;
  if (map.amount) fieldToOriginal.amount = map.amount;
  if (map.category) fieldToOriginal.category = map.category;
  if (map.description) fieldToOriginal.description = map.description;
  if (map.type) fieldToOriginal.txn_type = map.type;
  return fieldToOriginal;
}

function pick(row, columnMap, field) {
  const orig = columnMap[field];
  if (!orig) return undefined;
  return row[orig];
}

function rowToTransaction(row, columnMap, userId) {
  let dateRaw = pick(row, columnMap, "date");
  let amountRaw = pick(row, columnMap, "amount");
  let categoryRaw = pick(row, columnMap, "category");
  let descRaw = pick(row, columnMap, "description");
  let typeRaw = pick(row, columnMap, "txn_type");

  if (dateRaw == null || amountRaw == null) {
    const keys = Object.keys(row);
    const vals = keys.map((k) => row[k]).filter((v) => v != null && String(v).trim() !== "");
    if (vals.length >= 2) {
      if (dateRaw == null) dateRaw = vals[0];
      if (amountRaw == null) amountRaw = vals[1];
      if (categoryRaw == null && vals[2] != null) categoryRaw = vals[2];
    }
  }

  const date = parseDate(dateRaw);
  const signed = parseAmount(amountRaw);
  const amount = Math.abs(signed);
  const category = String(categoryRaw || "Imported").trim() || "Imported";
  const description = String(descRaw ?? "").trim();
  const type = inferType(typeRaw, signed);

  if (!date || Number.isNaN(amount)) {
    throw new Error("Invalid date or amount");
  }

  return { userId, date, amount, category, description, type };
}

function parseDate(v) {
  if (v == null) return null;
  const s = String(v).trim();
  const d = new Date(s);
  if (!Number.isNaN(d.getTime())) return d;
  const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) return new Date(`${m[3]}-${m[1].padStart(2, "0")}-${m[2].padStart(2, "0")}`);
  return null;
}

function parseAmount(v) {
  if (v == null) return NaN;
  const s = String(v).replace(/[$,]/g, "").trim();
  return parseFloat(s);
}

function inferType(typeRaw, signedAmount) {
  const t = String(typeRaw || "").toLowerCase();
  if (t.includes("income") || t === "in" || t === "credit") return "income";
  if (t.includes("expense") || t === "out" || t === "debit") return "expense";
  if (!Number.isNaN(signedAmount) && signedAmount < 0) return "expense";
  return "expense";
}
