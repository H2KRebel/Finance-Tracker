import { NavLink, Outlet } from "react-router-dom";
import { useEffect, useState } from "react";
import { getJSON } from "../api";
import { useAuth } from "../auth";

const linkClass = ({ isActive }) =>
  `nav-link ${isActive ? "nav-link--active" : ""}`;

export function Layout() {
  const [apiOk, setApiOk] = useState(null);
  const { user, logout } = useAuth();

  useEffect(() => {
    getJSON("/health")
      .then((h) => setApiOk(!!h?.ok))
      .catch(() => setApiOk(false));
  }, []);

  return (
    <div className="app-shell">
      <header className="top-bar">
        <div className="brand">
          <span className="brand-mark" aria-hidden />
          <div>
            <h1>Finance Tracker</h1>
            <p className="muted">Expenses, budgets, and trends</p>
          </div>
        </div>
        <div
          className={`status-pill ${apiOk === false ? "status-pill--bad" : ""}`}
          title="API health"
        >
          {apiOk === null ? "Checking API…" : apiOk ? "API online" : "API offline"}
        </div>
        <div className="row gap-sm wrap">
          <span className="muted">Signed in as {user?.name || user?.email}</span>
          <button type="button" className="btn btn--ghost" onClick={logout}>
            Log out
          </button>
        </div>
      </header>

      <nav className="main-nav" aria-label="Primary">
        <NavLink to="/" end className={linkClass}>
          Dashboard
        </NavLink>
        <NavLink to="/transactions" className={linkClass}>
          Transactions
        </NavLink>
        <NavLink to="/budgets" className={linkClass}>
          Budgets
        </NavLink>
        <NavLink to="/import" className={linkClass}>
          CSV import
        </NavLink>
      </nav>

      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}
