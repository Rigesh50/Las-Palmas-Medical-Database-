import { useState, useEffect } from "react";

const API_BASE = "http://127.0.0.1:8000";

const emptyCondition = { column: "", value: "" };

function DeleteRecord({ tableNames }) {
  const [table, setTable] = useState("Patient");
  const [rows, setRows] = useState([]);
  const [reloadKey, setReloadKey] = useState(0);
  const [loadingTable, setLoadingTable] = useState(false);

  const [conditions, setConditions] = useState([{ ...emptyCondition }]);
  const [confirming, setConfirming] = useState(false);
  const [typedConfirm, setTypedConfirm] = useState("");

  const [deleting, setDeleting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const columns = rows.length > 0 ? Object.keys(rows[0]) : [];

  // Load the table's rows (used for the column list and the preview)
  useEffect(() => {
    let cancelled = false;

    const loadRows = async () => {
      setLoadingTable(true);

      try {
        const response = await fetch(`${API_BASE}/tables/${table}`);
        if (!response.ok) {
          throw new Error(`Could not load table "${table}" (${response.status})`);
        }
        const data = await response.json();
        if (!cancelled) setRows(Array.isArray(data) ? data : []);
      } catch (err) {
        if (!cancelled) {
          setRows([]);
          setError(err.message);
        }
      } finally {
        if (!cancelled) setLoadingTable(false);
      }
    };

    loadRows();

    return () => {
      cancelled = true;
    };
  }, [table, reloadKey]);

  /* ----- Conditions ----- */

  const updateCondition = (index, field, value) => {
    setConditions((prev) =>
      prev.map((c, i) => (i === index ? { ...c, [field]: value } : c))
    );
    setConfirming(false);
    setTypedConfirm("");
    setMessage("");
    setError("");
  };

  const addCondition = () =>
    setConditions((prev) => [...prev, { ...emptyCondition }]);

  const removeCondition = (index) => {
    setConditions((prev) =>
      prev.length === 1 ? prev : prev.filter((_, i) => i !== index)
    );
    setConfirming(false);
  };

  const handleTableChange = (e) => {
    setTable(e.target.value);
    setConditions([{ ...emptyCondition }]);
    setConfirming(false);
    setTypedConfirm("");
    setMessage("");
    setError("");
  };

  // Only conditions with both a column and a value count
  const activeConditions = conditions.filter(
    (c) => c.column && c.value.trim() !== ""
  );

  const usedColumns = activeConditions.map((c) => c.column);
  const hasDuplicateColumns = new Set(usedColumns).size !== usedColumns.length;

  const matches = rows.filter((row) =>
    activeConditions.every(
      (c) => row[c.column] !== null && String(row[c.column]) === c.value.trim()
    )
  );

  const matchesWholeTable = rows.length > 0 && matches.length === rows.length;

  const canDelete =
    activeConditions.length > 0 &&
    !hasDuplicateColumns &&
    matches.length > 0 &&
    !deleting &&
    !loadingTable;

  // Build the { column: value } object the backend expects
  const buildConditionsObject = () => {
    const result = {};
    for (const c of activeConditions) {
      const sample = rows.find((r) => r[c.column] !== null)?.[c.column];
      result[c.column] =
        typeof sample === "number" ? Number(c.value) : c.value.trim();
    }
    return result;
  };

  /* ----- Delete ----- */

  const handleDelete = async () => {
    setError("");
    setMessage("");
    setDeleting(true);

    try {
      const response = await fetch(`${API_BASE}/delete/${table}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conditions: buildConditionsObject() }),
      });

      const data = await response.json();

      if (!response.ok) {
        const detail =
          typeof data.detail === "string"
            ? data.detail
            : JSON.stringify(data.detail);
        throw new Error(detail || "Delete failed.");
      }

      setMessage(`${data.rows_deleted} record(s) deleted from ${table}.`);
      setConditions([{ ...emptyCondition }]);
      setConfirming(false);
      setTypedConfirm("");
      setReloadKey((k) => k + 1); // refresh the preview data
    } catch (err) {
      setError(err.message || "Unable to delete record.");
      setConfirming(false);
    } finally {
      setDeleting(false);
    }
  };

  const confirmReady = !matchesWholeTable || typedConfirm === "DELETE";

  return (
    <div className="insert-page">
      <div className="page-header">
        <h1>Delete Record</h1>
        <p>
          Remove records that match a condition. At least one condition is
          required, so a table can never be emptied by accident.
        </p>
      </div>

      <div className="insert-card">
        <label htmlFor="deleteTableSelect">Select Table</label>

        <select
          id="deleteTableSelect"
          value={table}
          onChange={handleTableChange}
        >
          {tableNames.map((tableName) => (
            <option key={tableName} value={tableName}>
              {tableName}
            </option>
          ))}
        </select>

        <label>Delete records where</label>

        {conditions.map((condition, index) => (
          <div
            key={index}
            style={{ display: "flex", gap: "8px", marginBottom: "8px" }}
          >
            <select
              value={condition.column}
              onChange={(e) => updateCondition(index, "column", e.target.value)}
              disabled={columns.length === 0}
            >
              <option value="">
                {loadingTable ? "Loading..." : "Select column"}
              </option>
              {columns.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>

            <span style={{ alignSelf: "center" }}>=</span>

            <input
              type="text"
              value={condition.value}
              onChange={(e) => updateCondition(index, "value", e.target.value)}
              placeholder="value"
            />

            <button
              type="button"
              onClick={() => removeCondition(index)}
              disabled={conditions.length === 1}
              title="Remove condition"
            >
              ✕
            </button>
          </div>
        ))}

        <button type="button" onClick={addCondition}>
          + Add another condition (AND)
        </button>

        <p className="insert-help">
          Values must match exactly. With several conditions, a record is
          deleted only if it matches all of them.
        </p>

        {hasDuplicateColumns && (
          <div className="insert-error">
            Each column can only be used once. Remove the duplicate.
          </div>
        )}

        {/* Preview of what will be deleted */}
        {activeConditions.length === 0 ? (
          <p className="insert-help">
            Add at least one condition to preview the records that would be
            deleted.
          </p>
        ) : (
          <>
            <p>
              <strong>{matches.length}</strong> record(s) match
              {matches.length === 1 ? "es" : ""} and would be deleted:
            </p>

            {matches.length > 0 && (
              <div className="data-table-container">
                <table className="data-table">
                  <thead>
                    <tr>
                      {columns.map((column) => (
                        <th key={column}>{column}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {matches.slice(0, 10).map((row, index) => (
                      <tr key={index}>
                        {columns.map((column) => (
                          <td key={column}>
                            {row[column] === null ? "—" : String(row[column])}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
                {matches.length > 10 && (
                  <p className="insert-help">
                    Showing the first 10 of {matches.length} matches.
                  </p>
                )}
              </div>
            )}

            {matchesWholeTable && (
              <div className="insert-error">
                Warning: this condition matches every record in {table}.
              </div>
            )}
          </>
        )}

        {/* Two-step confirmation */}
        {!confirming ? (
          <button
            type="button"
            disabled={!canDelete}
            onClick={() => setConfirming(true)}
          >
            Delete {matches.length > 0 ? `${matches.length} record(s)` : "Records"}
          </button>
        ) : (
          <div className="insert-error">
            <p>
              <strong>
                Permanently delete {matches.length} record(s) from {table}?
              </strong>{" "}
              This cannot be undone.
            </p>

            {matchesWholeTable && (
              <input
                type="text"
                value={typedConfirm}
                onChange={(e) => setTypedConfirm(e.target.value)}
                placeholder='Type DELETE to confirm'
              />
            )}

            <div style={{ display: "flex", gap: "8px", marginTop: "8px" }}>
              <button
                type="button"
                onClick={handleDelete}
                disabled={!confirmReady || deleting}
              >
                {deleting ? "Deleting..." : "Yes, delete"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirming(false);
                  setTypedConfirm("");
                }}
                disabled={deleting}
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {message && <div className="insert-success">{message}</div>}
        {error && <div className="insert-error">{error}</div>}
      </div>
    </div>
  );
}

export default DeleteRecord;