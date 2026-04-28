import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth";

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: "", password: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      await login(form.email, form.password);
      const to = location.state?.from?.pathname || "/";
      navigate(to, { replace: true });
    } catch (error) {
      setErr(error.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-wrap">
      <section className="card auth-card">
        <h2>Log in</h2>
        <p className="muted">Access your transactions, budgets, and reports.</p>
        {err && <div className="banner banner--error">{err}</div>}
        <form className="form-grid" onSubmit={onSubmit}>
          <label className="span-2">
            Email
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            />
          </label>
          <label className="span-2">
            Password
            <input
              type="password"
              required
              value={form.password}
              onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
            />
          </label>
          <div className="form-actions span-2">
            <button type="submit" className="btn btn--primary" disabled={busy}>
              {busy ? "Logging in..." : "Log in"}
            </button>
          </div>
        </form>
        <p className="muted">
          New here? <Link to="/signup">Create an account</Link>
        </p>
      </section>
    </div>
  );
}
