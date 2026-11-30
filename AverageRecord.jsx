import { useState, useEffect } from "react";

const API_BASE = "http://127.0.0.1:8000";

function AverageRecord({ tableNames }) {
  const [table, setTable] = useState("Patient");
  const [columns, setColumns] = useState([]);
  const [column, setColumn] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loadingColumns, setLoadingColumns] = useState(false);
  const [loading, setLoading] = useState(false);

  // When the table changes, find which of its columns are numeric
  useEffect(() => {
    let cancelled = false;

    const loadColumns = async () => {
      setLoadingColumns(true);
      setColumns([]);
      setColumn("");
      setResult(null);
      setError("");

      try {
        const response = await fetch(`${API_BASE}/tables/${table}`);
        if (!response.ok) {
          throw new Error(`Could not load table "${table}" (${response.status})`);
        }

        const rows = await response.json();

        if (!Array.isArray(rows) || rows.length === 0) {
          if (!cancelled) setError(`Table "${table}" has no rows to average.`);
          return;
        }

        // A column is numeric if any row holds a number in it
        const numericColumns = Object.keys(rows[0]).filter((key) =>
          rows.some((row) => typeof row[key] === "number")
        );

        if (!cancelled) {
          setColumns(numericColumns);
          setColumn(numericColumns[0] ?? "");
          if (numericColumns.length === 0) {
            setError(`Table "${table}" has no numeric columns.`);
          }
        }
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

  const handleCalculate = async (e) => {
    e.preventDefault();

    setResult(null);
    setError("");

    if (!column) {
      setError("Please choose a column.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        `${API_BASE}/average/${table}/${column}`
      );

      const data = await response.json();

      if (!response.ok) {
        const detail =
          typeof data.detail === "string"
            ? data.detail
            : JSON.stringify(data.detail);
        throw new Error(detail || "Could not calculate the average.");
      }

      setResult(data);
    } catch (err) {
      setError(err.message || "Unable to calculate the average.");
    } finally {
      setLoading(false);
    }
  };

  const formatAverage = (value) => {
    if (value === null || value === undefined) return "No data (all values are empty)";
    const number = Number(value);
    return Number.isNaN(number) ? String(value) : number.toLocaleString(undefined, {
      maximumFractionDigits: 2,
    });
  };

  return (
    <div className="insert-page">
      <div className="page-header">
        <h1>Calculate Average</h1>
        <p>Find the average of a numeric column in any table.</p>
      </div>

      <div className="insert-card">
        <form onSubmit={handleCalculate}>
          <label htmlFor="avgTableSelect">Select Table</label>

          <select
            id="avgTableSelect"
            value={table}
            onChange={(e) => setTable(e.target.value)}
          >
            {tableNames.map((tableName) => (
              <option key={tableName} value={tableName}>
                {tableName}
              </option>
            ))}
          </select>

          <label htmlFor="avgColumnSelect">Select Column</label>

          <select
            id="avgColumnSelect"
            value={column}
            onChange={(e) => {
              setColumn(e.target.value);
              setResult(null);
              setError("");
            }}
            disabled={loadingColumns || columns.length === 0}
          >
            {loadingColumns && <option value="">Loading columns...</option>}
            {!loadingColumns && columns.length === 0 && (
              <option value="">No numeric columns</option>
            )}
            {columns.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>

          <p className="insert-help">
            Only columns that contain numbers are listed.
          </p>

          <button type="submit" disabled={loading || loadingColumns || !column}>
            {loading ? "Calculating..." : "Calculate Average"}
          </button>
        </form>

        {result && (
          <div className="insert-success">
            Average of <strong>{result.column}</strong> in{" "}
            <strong>{result.table}</strong>:{" "}
            <strong>{formatAverage(result.average)}</strong>
          </div>
        )}

        {error && <div className="insert-error">{error}</div>}
      </div>
    </div>
  );
}

export default AverageRecord;
