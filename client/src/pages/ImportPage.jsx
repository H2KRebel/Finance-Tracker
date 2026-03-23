import { useState } from "react";
import { uploadCSV } from "../api";

export function ImportPage() {
  const [status, setStatus] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const onFile = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setErr("");
    setStatus(null);
    setBusy(true);
    uploadCSV(file)
      .then((r) => {
        setStatus(r);
      })
      .catch((e) => setErr(e.message))
      .finally(() => setBusy(false));
  };

  return (
    <div className="stack">
      {err && <div className="banner banner--error">{err}</div>}

      <section className="card">
        <h2>Import CSV</h2>
        <p className="muted">
          Upload a CSV with headers such as{" "}
          <code>date, amount, category, description, type</code>. Types:{" "}
          <code>expense</code> or <code>income</code>. Negative amounts are treated as expenses.
        </p>
        <p className="muted">
          <a href="/sample-transactions.csv" download>
            Download sample CSV
          </a>
        </p>

        <label className="file-drop">
          <input type="file" accept=".csv,text/csv" disabled={busy} onChange={onFile} />
          <span>{busy ? "Importing…" : "Choose CSV file"}</span>
        </label>

        {status && (
          <div className="banner banner--ok">
            Imported <strong>{status.imported}</strong> of {status.attempted} rows.
            {status.rowErrors?.length > 0 && (
              <details className="import-details">
                <summary>Some rows were skipped</summary>
                <ul>
                  {status.rowErrors.map((r, i) => (
                    <li key={i}>
                      Row {r.row}: {r.message}
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
