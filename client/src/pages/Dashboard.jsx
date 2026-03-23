import { useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { getJSON } from "../api";

const PIE_COLORS = [
  "#34d399",
  "#2dd4bf",
  "#38bdf8",
  "#818cf8",
  "#c084fc",
  "#f472b6",
  "#fb7185",
  "#fbbf24",
];

function defaultRange() {
  const to = new Date();
  const from = new Date();
  from.setMonth(from.getMonth() - 2);
  return {
    from: from.toISOString().slice(0, 10),
    to: to.toISOString().slice(0, 10),
  };
}

function currentPeriod() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function Dashboard() {
  const [{ from, to }, setRange] = useState(defaultRange);
  const [summary, setSummary] = useState(null);
  const [budgetActual, setBudgetActual] = useState(null);
  const [trends, setTrends] = useState(null);
  const [err, setErr] = useState("");
  const period = currentPeriod();

  useEffect(() => {
    const q = new URLSearchParams({ from, to }).toString();
    setErr("");
    Promise.all([
      getJSON(`/analytics/summary?${q}`),
      getJSON(`/analytics/budget-vs-actual?period=${period}`),
      getJSON("/analytics/trends?months=12"),
    ])
      .then(([s, b, t]) => {
        setSummary(s);
        setBudgetActual(b);
        setTrends(t);
      })
      .catch((e) => setErr(e.message));
  }, [from, to, period]);

  const monthlyBars = useMemo(() => {
    if (!trends?.expenseByMonth?.length && !trends?.incomeByMonth?.length) return [];
    const map = new Map();
    for (const row of trends?.expenseByMonth || []) {
      map.set(row._id, { month: row._id, expense: row.total, income: 0 });
    }
    for (const row of trends?.incomeByMonth || []) {
      const cur = map.get(row._id) || { month: row._id, expense: 0, income: 0 };
      cur.income = row.total;
      map.set(row._id, cur);
    }
    return [...map.values()].sort((a, b) => a.month.localeCompare(b.month));
  }, [trends]);

  const pieData = useMemo(() => {
    return (summary?.byCategory || []).map((c) => ({
      name: c._id,
      value: Math.round(c.total * 100) / 100,
    }));
  }, [summary]);

  const budgetBars = useMemo(() => {
    return (budgetActual?.rows || []).map((r) => ({
      category: r.category,
      limit: r.limit,
      spent: Math.round(r.spent * 100) / 100,
    }));
  }, [budgetActual]);

  return (
    <div className="stack">
      {err && <div className="banner banner--error">{err}</div>}

      <section className="card">
        <div className="card-header">
          <h2>Summary</h2>
          <div className="row gap-sm">
            <label className="field-inline">
              <span className="muted">From</span>
              <input
                type="date"
                value={from}
                onChange={(e) => setRange((r) => ({ ...r, from: e.target.value }))}
              />
            </label>
            <label className="field-inline">
              <span className="muted">To</span>
              <input
                type="date"
                value={to}
                onChange={(e) => setRange((r) => ({ ...r, to: e.target.value }))}
              />
            </label>
          </div>
        </div>
        {summary && (
          <div className="stat-grid">
            <div className="stat">
              <span className="muted">Income</span>
              <strong className="text-income">${summary.income.toFixed(2)}</strong>
            </div>
            <div className="stat">
              <span className="muted">Expenses</span>
              <strong className="text-expense">${summary.expense.toFixed(2)}</strong>
            </div>
            <div className="stat">
              <span className="muted">Net</span>
              <strong className={summary.net >= 0 ? "text-income" : "text-expense"}>
                ${summary.net.toFixed(2)}
              </strong>
            </div>
          </div>
        )}
      </section>

      <div className="grid-2">
        <section className="card chart-card">
          <h3>Expenses by category</h3>
          <div className="chart-wrap">
            {pieData.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={88}
                    paddingAngle={2}
                  >
                    {pieData.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => `$${v}`} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="muted center-pad">No expense data in this range.</p>
            )}
          </div>
        </section>

        <section className="card chart-card">
          <h3>Income vs expense by month</h3>
          <div className="chart-wrap chart-wrap--tall">
            {monthlyBars.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyBars}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} />
                  <YAxis stroke="#94a3b8" fontSize={12} />
                  <Tooltip formatter={(v) => `$${v}`} />
                  <Legend />
                  <Bar dataKey="income" fill="#34d399" name="Income" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="expense" fill="#fb7185" name="Expense" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="muted center-pad">No monthly data yet.</p>
            )}
          </div>
        </section>
      </div>

      <section className="card chart-card">
        <div className="card-header">
          <h3>Budget vs actual</h3>
          <span className="muted">{period} (calendar month)</span>
        </div>
        <div className="chart-wrap chart-wrap--mid">
          {budgetBars.length ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={budgetBars} layout="vertical" margin={{ left: 24 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis type="number" stroke="#94a3b8" fontSize={12} />
                <YAxis type="category" dataKey="category" width={120} stroke="#94a3b8" fontSize={11} />
                <Tooltip formatter={(v) => `$${v}`} />
                <Legend />
                <Bar dataKey="limit" fill="#64748b" name="Limit" radius={[0, 4, 4, 0]} />
                <Bar dataKey="spent" fill="#38bdf8" name="Spent" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="muted center-pad">
              Add budgets for {period} on the Budgets page to see this chart.
            </p>
          )}
        </div>
        {budgetActual?.uncategorizedSpent > 0 && (
          <p className="muted small-foot">
            Uncategorized spending this month: ${budgetActual.uncategorizedSpent.toFixed(2)}
          </p>
        )}
      </section>
    </div>
  );
}
