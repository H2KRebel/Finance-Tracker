import { useEffect, useState } from "react";
import { del, getJSON, sendJSON } from "../api";

export function Transactions() {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [categories, setCategories] = useState([]);
  const [filter, setFilter] = useState({ category: "", type: "" });
  const [err, setErr] = useState("");
  const [editingId, setEditingId] = useState("");
  const [form, setForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    amount: "",
    category: "",
    customCategory: "",
    description: "",
    type: "expense",
  });

  const limit = 20;
  const isEditing = Boolean(editingId);

  const resetForm = () => {
    setForm({
      date: new Date().toISOString().slice(0, 10),
      amount: "",
      category: "",
      customCategory: "",
      description: "",
      type: "expense",
    });
    setEditingId("");
  };

  const load = () => {
    setErr("");
    const q = new URLSearchParams({
      page: String(page),
      limit: String(limit),
      ...(filter.category ? { category: filter.category } : {}),
      ...(filter.type ? { type: filter.type } : {}),
    });
    getJSON(`/transactions?${q}`)
      .then((d) => {
        setItems(d.items || []);
        setTotal(d.total || 0);
      })
      .catch((e) => setErr(e.message));
  };

  useEffect(() => {
    load();
  }, [page, filter.category, filter.type]);

  useEffect(() => {
    getJSON("/transactions/categories")
      .then(setCategories)
      .catch(() => {});
  }, []);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  const onSubmit = (e) => {
    e.preventDefault();
    setErr("");
    const categoryValue = form.category === "__custom__" ? form.customCategory.trim() : form.category;
    if (!categoryValue) {
      setErr("Please select or enter a category");
      return;
    }
    sendJSON(isEditing ? `/transactions/${editingId}` : "/transactions", isEditing ? "PATCH" : "POST", {
      ...form,
      category: categoryValue,
      amount: parseFloat(form.amount),
    })
      .then(() => {
        resetForm();
        if (!isEditing) setPage(1);
        load();
        getJSON("/transactions/categories").then(setCategories).catch(() => {});
      })
      .catch((e) => setErr(e.message));
  };

  const startEdit = (tx) => {
    const existing = categories.includes(tx.category);
    setForm({
      date: new Date(tx.date).toISOString().slice(0, 10),
      amount: String(tx.amount ?? ""),
      category: existing ? tx.category : "__custom__",
      customCategory: existing ? "" : tx.category,
      description: tx.description || "",
      type: tx.type === "income" ? "income" : "expense",
    });
    setEditingId(tx._id);
    setErr("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const remove = (id) => {
    if (!confirm("Delete this transaction?")) return;
    del(`/transactions/${id}`)
      .then(() => load())
      .catch((e) => setErr(e.message));
  };

  return (
    <div className="stack">
      {err && <div className="banner banner--error">{err}</div>}

      <section className="card">
        <h2>{isEditing ? "Edit transaction" : "Add transaction"}</h2>
        <form className="form-grid" onSubmit={onSubmit}>
          <label>
            Date
            <input
              type="date"
              required
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
            />
          </label>
          <label>
            Amount
            <input
              type="number"
              step="0.01"
              min="0"
              required
              placeholder="0.00"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
            />
          </label>
          <label>
            Category
            <select
              required
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              <option value="">Select category</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
              <option value="__custom__">Other (type new)</option>
            </select>
          </label>
          {form.category === "__custom__" && (
            <label>
              New category
              <input
                required
                value={form.customCategory}
                onChange={(e) => setForm({ ...form, customCategory: e.target.value })}
              />
            </label>
          )}
          <label>
            Type
            <select
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
            >
              <option value="expense">Expense</option>
              <option value="income">Income</option>
            </select>
          </label>
          <label className="span-2">
            Description
            <input
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </label>
          <div className="form-actions span-2">
            <button type="submit" className="btn btn--primary">
              {isEditing ? "Update" : "Save"}
            </button>
            {isEditing && (
              <button type="button" className="btn btn--ghost" onClick={resetForm}>
                Cancel
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="card">
        <div className="card-header">
          <h2>All transactions</h2>
          <div className="row gap-sm wrap">
            <select
              value={filter.type}
              onChange={(e) => {
                setPage(1);
                setFilter((f) => ({ ...f, type: e.target.value }));
              }}
            >
              <option value="">All types</option>
              <option value="expense">Expense</option>
              <option value="income">Income</option>
            </select>
            <select
              value={filter.category}
              onChange={(e) => {
                setPage(1);
                setFilter((f) => ({ ...f, category: e.target.value }));
              }}
            >
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Category</th>
                <th>Description</th>
                <th>Type</th>
                <th className="num">Amount</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {items.map((t) => (
                <tr key={t._id}>
                  <td>{new Date(t.date).toLocaleDateString()}</td>
                  <td>{t.category}</td>
                  <td className="ellipsis">{t.description || "—"}</td>
                  <td>
                    <span className={`pill pill--${t.type}`}>{t.type}</span>
                  </td>
                  <td className={`num ${t.type === "income" ? "text-income" : "text-expense"}`}>
                    ${Number(t.amount).toFixed(2)}
                  </td>
                  <td>
                    <div className="row gap-sm">
                    <button
                      type="button"
                      className="btn btn--ghost"
                      onClick={() => startEdit(t)}
                    >
                      Edit
                    </button>
                    <button type="button" className="btn btn--ghost" onClick={() => remove(t._id)}>
                      Delete
                    </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="pager">
          <button
            type="button"
            className="btn btn--ghost"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            Previous
          </button>
          <span className="muted">
            Page {page} / {totalPages} ({total} total)
          </span>
          <button
            type="button"
            className="btn btn--ghost"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </button>
        </div>
      </section>
    </div>
  );
}
