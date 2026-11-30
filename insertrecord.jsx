import { useState, useEffect } from "react";

const API_BASE = "http://127.0.0.1:8000";

// Map a MySQL column type to an HTML input type
function inputTypeFor(sqlType = "") {
  const t = sqlType.toLowerCase();
  if (t.includes("datetime") || t.includes("timestamp")) return "datetime-local";
  if (t.startsWith("date")) return "date";
  if (t.startsWith("time")) return "time";
  if (
    t.includes("int") ||
    t.includes("decimal") ||
    t.includes("float") ||
    t.includes("double")
  ) {
    return "number";
  }
  return "text";
}

function InsertRecord({ tableNames }) {
  const [table, setTable] = useState("Patient");
  const [columns, setColumns] = useState([]);
  const [values, setValues] = useState({});
  const [loadingColumns, setLoadingColumns] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Load the column names whenever the selected table changes
  useEffect(() => {
    let cancelled = false;

    const loadColumns = async () => {
      setLoadingColumns(true);
      setColumns([]);
      setValues({});
      setMessage("");
      setError("");

      try {
        const response = await fetch(`${API_BASE}/columns/${table}`);
        if (!response.ok) {
          throw new Error(
            `Could not load columns for "${table}" (${response.status})`
          );
        }
        const data = await response.json();
        if (!cancelled) setColumns(data);
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoadingColumns(false);
      }
    };

    loadColumns();

    return () => {
      cancelled = true;
    };
  }, [table]);

  const handleChange = (field, value) => {
    setValues((prev) => ({ ...prev, [field]: value }));
  };

  const handleInsert = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");

    // Build the payload from the filled-in fields only
    const payload = {};
    for (const col of columns) {
      const raw = values[col.Field];
      if (raw === undefined || raw === "") continue;

      const type = inputTypeFor(col.Type);
      if (type === "number") {
        payload[col.Field] = Number(raw);
      } else if (type === "datetime-local") {
        payload[col.Field] =
          raw.replace("T", " ") + (raw.length === 16 ? ":00" : "");
      } else {
        payload[col.Field] = raw;
      }
    }

    if (Object.keys(payload).length === 0) {
      setError("Enter at least one value before inserting.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_BASE}/insert/${table}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ values: payload }),
      });

      const data = await response.json();

      if (!response.ok) {
        // MySQL errors come back in data.detail and are shown as-is
        const detail =
          typeof data.detail === "string"
            ? data.detail
            : JSON.stringify(data.detail);
        throw new Error(detail || "Insert failed.");
      }

      setMessage(data.message || "Record inserted successfully!");
      setValues({});
    } catch (err) {
      setError(err.message || "Unable to insert record.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="insert-page">
      <div className="page-header">
        <h1>Insert Record</h1>
        <p>Choose a table, then enter the values for the new record.</p>
      </div>

      <div className="insert-card">
        <form onSubmit={handleInsert}>
          <label htmlFor="tableSelect">Select Table</label>

          <select
            id="tableSelect"
            value={table}
            onChange={(e) => setTable(e.target.value)}
          >
            {tableNames.map((tableName) => (
              <option key={tableName} value={tableName}>
                {tableName}
              </option>
            ))}
          </select>

          {loadingColumns && <p>Loading columns...</p>}

          {columns.map((col) => {
            const isAuto = (col.Extra || "")
              .toLowerCase()
              .includes("auto_increment");
            const required =
              col.Null === "NO" && col.Default === null && !isAuto;
            const type = inputTypeFor(col.Type);

            return (
              <div key={col.Field}>
                <label htmlFor={`field-${col.Field}`}>
                  {col.Field}
                  {required ? " *" : ""}
                  {col.Key === "PRI" ? " (primary key)" : ""}
                  {isAuto ? " (auto-generated, optional)" : ""}
                </label>

                <input
                  id={`field-${col.Field}`}
                  type={type}
                  step={type === "number" ? "any" : undefined}
                  value={values[col.Field] ?? ""}
                  onChange={(e) => handleChange(col.Field, e.target.value)}
                  placeholder={col.Type}
                />
              </div>
            );
          })}

          {columns.length > 0 && (
            <p className="insert-help">
              Fields marked * are required. Leave a field empty to use its
              default or NULL.
            </p>
          )}

          <button
            type="submit"
            disabled={loading || loadingColumns || columns.length === 0}
          >
            {loading ? "Inserting..." : "Insert Record"}
          </button>
        </form>

        {message && <div className="insert-success">{message}</div>}
        {error && <div className="insert-error">{error}</div>}
      </div>
    </div>
  );
}

export default InsertRecord;