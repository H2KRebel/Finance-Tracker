import { useEffect, useState } from "react";
import { del, getJSON, sendJSON } from "../api";

function monthOptions() {
  const out = [];
  const d = new Date();
  for (let i = 0; i < 18; i++) {
    const dt = new Date(d.getFullYear(), d.getMonth() - i, 1);
    const p = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`;
    out.push(p);
  }
  return out;
}

export function Budgets() {
  const periods = monthOptions();
  const [period, setPeriod] = useState(periods[0]);
  const [rows, setRows] = useState([]);
  const [categories, setCategories] = useState([]);
  const [err, setErr] = useState("");
  const [form, setForm] = useState({ category: "", customCategory: "", limit: "" });

  const load = () => {
    setErr("");
    getJSON(`/budgets?period=${encodeURIComponent(period)}`)
      .then(setRows)
      .catch((e) => setErr(e.message));
  };

  useEffect(() => {
    load();
  }, [period]);

  useEffect(() => {
    getJSON("/transactions/categories")
      .then(setCategories)
      .catch(() => {});
  }, []);

  const onSubmit = (e) => {
    e.preventDefault();
    setErr("");
    const categoryValue = form.category === "__custom__" ? form.customCategory.trim() : form.category;
    if (!categoryValue) {
      setErr("Please select or enter a category");
      return;
    }
    sendJSON("/budgets", "POST", {
      period,
      category: categoryValue,
      limit: parseFloat(form.limit),
    })
      .then(() => {
        setForm({ category: "", customCategory: "", limit: "" });
        load();
      })
      .catch((e) => setErr(e.message));
  };

  const updateLimit = (id, limit) => {
    sendJSON(`/budgets/${id}`, "PATCH", { limit: parseFloat(limit) })
      .then(() => load())
      .catch((e) => setErr(e.message));
  };

  const remove = (id) => {
    if (!confirm("Remove this budget line?")) return;
    del(`/budgets/${id}`)
      .then(() => load())
      .catch((e) => setErr(e.message));
  };

  return (
    <div className="stack">
      {err && <div className="banner banner--error">{err}</div>}

      <section className="card">
        <div className="card-header">
          <h2>Budgets</h2>
          <label className="field-inline">
            <span className="muted">Month</span>
            <select value={period} onChange={(e) => setPeriod(e.target.value)}>
              {periods.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </label>
        </div>

        <form className="form-grid budget-form" onSubmit={onSubmit}>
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
                placeholder="e.g. Groceries"
                value={form.customCategory}
                onChange={(e) => setForm({ ...form, customCategory: e.target.value })}
              />
            </label>
          )}
          <label>
            Monthly limit ($)
            <input
              type="number"
              step="0.01"
              min="0"
              required
              value={form.limit}
              onChange={(e) => setForm({ ...form, limit: e.target.value })}
            />
          </label>
          <div className="form-actions">
            <button type="submit" className="btn btn--primary">
              Save budget
            </button>
          </div>
        </form>
      </section>

      <section className="card">
        <h3>Lines for {period}</h3>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Category</th>
                <th className="num">Limit</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((b) => (
                <tr key={b._id}>
                  <td>{b.category}</td>
                  <td className="num">
                    <input
                      className="input-inline"
                      type="number"
                      step="0.01"
                      min="0"
                      defaultValue={b.limit}
                      onBlur={(e) => {
                        const v = e.target.value;
                        if (v !== String(b.limit)) updateLimit(b._id, v);
                      }}
                    />
                  </td>
                  <td>
                    <button type="button" className="btn btn--ghost" onClick={() => remove(b._id)}>
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!rows.length && <p className="muted">No budgets for this month yet.</p>}
      </section>
    </div>
  );
}
