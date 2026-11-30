import { useState, useEffect } from "react";
import "./App.css";
import InsertRecord from "./insertrecord";
import AverageRecord from "./AverageRecord";
import DeleteRecord from "./DeleteRecord";
const API_BASE = "http://127.0.0.1:8000";

// Sidebar names match the backend table names exactly
const menuItems = [
  { name: "Dashboard", icon: "▦" },
  { name: "Patient", icon: "♙" },
  { name: "Physician", icon: "⚕" },
  { name: "Department", icon: "▤" },
  { name: "AffiliatedWith", icon: "⇄" },
  { name: "Procedure", icon: "⌘" },
  { name: "Nurse", icon: "♧" },
  { name: "Medication", icon: "✚" },
  { name: "Prescribes", icon: "℞" },
  { name: "Room", icon: "▣" },
  { name: "Stay", icon: "⌂" },
  { name: "Undergoes", icon: "✚" },
  { name: "OnCall", icon: "◷" },
  { name: "Appointment", icon: "▦" },
];

const tableNames = menuItems.slice(1).map((item) => item.name);

function App() {
  const [activePage, setActivePage] = useState("Dashboard");

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [counts, setCounts] = useState({});

  const isTablePage = tableNames.includes(activePage);

const isPlaceholderPage =
  activePage !== "Dashboard" &&
  activePage !== "Insert" &&
  activePage !== "Average" &&
  activePage !== "Delete" &&
  !isTablePage;

  // Fetch rows for whichever table page is open
  useEffect(() => {
    if (!tableNames.includes(activePage)) return;

    let cancelled = false;

    const fetchTable = async () => {
      setLoading(true);
      setError("");
      setRows([]);

      try {
        const response = await fetch(`${API_BASE}/tables/${activePage}`);

        if (!response.ok) {
          throw new Error(`API error ${response.status} for table "${activePage}"`);
        }

        const data = await response.json();
        if (!cancelled) setRows(Array.isArray(data) ? data : []);
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchTable();

    return () => {
      cancelled = true;
    };
  }, [activePage]);

  // Fetch counts for the dashboard cards
  useEffect(() => {
    if (activePage !== "Dashboard") return;

    ["Patient", "Physician", "Department", "Appointment"].forEach((table) => {
      fetch(`${API_BASE}/tables/${table}`)
        .then((response) => {
          if (!response.ok) throw new Error("count failed");
          return response.json();
        })
        .then((data) => setCounts((prev) => ({ ...prev, [table]: data.length })))
        .catch(() => {
          /* card keeps showing "—" */
        });
    });
  }, [activePage]);

  const stats = [
    { title: "Total Patients", table: "Patient", icon: "♙", color: "blue" },
    { title: "Physicians", table: "Physician", icon: "⚕", color: "green" },
    { title: "Departments", table: "Department", icon: "▤", color: "purple" },
    { title: "Appointments", table: "Appointment", icon: "▣", color: "orange" },
  ];

  return (
    <div className="app-container">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">✚</div>
          <div>
            <h2>Las Palmas</h2>
            <p>Medical Database</p>
          </div>
        </div>

        <p className="menu-label">MAIN MENU</p>

        <nav>
          {menuItems.map((item) => (
            <button
              key={item.name}
              className={`menu-item ${activePage === item.name ? "active" : ""}`}
              onClick={() => setActivePage(item.name)}
            >
              <span className="menu-icon">{item.icon}</span>
              {item.name}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="database-status">
            <span className="status-dot"></span>
            Database System
            <small>Management Portal</small>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        {/* Topbar */}
        <header className="topbar">
          <div>
            <h2>{activePage}</h2>
            <p>Las Palmas Medical Database Management System</p>
          </div>

          <div className="topbar-right">
            <div className="connection-badge">
              <span className="status-dot"></span>
              System Interface
            </div>

            <div className="profile">
              <div className="profile-avatar">LP</div>
              <div className="profile-text">
                <strong>Administrator</strong>
                <small>Database Admin</small>
              </div>
            </div>
          </div>
        </header>

        {/* Dashboard */}
        {activePage === "Dashboard" && (
          <>
            <section className="welcome-section">
              <div>
                <h1>Welcome to Las Palmas Medical</h1>
                <p>
                  Manage hospital records, explore tables, and perform
                  database operations from one place.
                </p>
              </div>
              <div className="welcome-icon">✚</div>
            </section>

            {/* Statistics Cards */}
            <section className="stats-grid">
              {stats.map((stat) => (
                <div className="stat-card" key={stat.title}>
                  <div className={`stat-icon ${stat.color}`}>{stat.icon}</div>
                  <div className="stat-info">
                    <p>{stat.title}</p>
                    <h2>{counts[stat.table] ?? "—"}</h2>
                    <small>Database overview</small>
                  </div>
                </div>
              ))}
            </section>

            {/* Quick Actions */}
            <section className="section">
              <div className="section-heading">
                <div>
                  <h2>Database Operations</h2>
                  <p>Choose an operation to manage your database</p>
                </div>
              </div>

              <div className="operations-grid">
                <button
                  className="operation-card"
                  onClick={() => setActivePage("Patient")}
                >
                  <div className="operation-icon blue">▤</div>
                  <h3>View Records</h3>
                  <p>Explore and retrieve records from database tables.</p>
                  <span className="operation-link">Explore tables →</span>
                </button>

                <button
                  className="operation-card"
                  onClick={() => setActivePage("Insert")}
                >
                  <div className="operation-icon green">＋</div>
                  <h3>Insert Record</h3>
                  <p>Add new information to your database tables.</p>
                  <span className="operation-link">Add record →</span>
                </button>

                <button
                  className="operation-card"
                  onClick={() => setActivePage("Average")}
                >
                  <div className="operation-icon purple">∑</div>
                  <h3>Calculate Average</h3>
                  <p>Calculate the average of numeric columns.</p>
                  <span className="operation-link">Calculate →</span>
                </button>

                <button
                  className="operation-card"
                  onClick={() => setActivePage("Delete")}
                >
                  <div className="operation-icon red">⌫</div>
                  <h3>Delete Record</h3>
                  <p>Remove records using specified conditions.</p>
                  <span className="operation-link">Manage records →</span>
                </button>
              </div>
            </section>

            {/* Database Tables */}
            <section className="section table-section">
              <div className="section-heading">
                <div>
                  <h2>Database Tables</h2>
                  <p>Access your hospital database tables</p>
                </div>
              </div>

              <div className="table-list">
                {menuItems.slice(1).map((item) => (
                  <button
                    key={item.name}
                    className="table-list-item"
                    onClick={() => setActivePage(item.name)}
                  >
                    <span className="table-item-icon">{item.icon}</span>
                    <span>{item.name}</span>
                    <span className="table-arrow">→</span>
                  </button>
                ))}
              </div>
            </section>
          </>
        )}

        {/* Insert page */}
        {activePage === "Insert" && (
          <InsertRecord tableNames={tableNames} />
        )}
        {activePage === "Average" && (
  <AverageRecord tableNames={tableNames} />
)}
{/* Delete page */}
{activePage === "Delete" && (
  <DeleteRecord tableNames={tableNames} />
)}

        {/* Table pages: all 13 tables */}
        {isTablePage && (
          <section className="patients-page">
            <div className="section-heading">
              <div>
                <h2>{activePage} Records</h2>
                <p>View {activePage} information stored in the database.</p>
              </div>
            </div>

            {loading && <p>Loading {activePage} records...</p>}

            {error && <p className="error-message">{error}</p>}

            {!loading && !error && (
              <div className="data-table-container">
                {rows.length > 0 ? (
                  <table className="data-table">
                    <thead>
                      <tr>
                        {Object.keys(rows[0]).map((column) => (
                          <th key={column}>{column}</th>
                        ))}
                      </tr>
                    </thead>

                    <tbody>
                      {rows.map((row, index) => (
                        <tr key={index}>
                          {Object.values(row).map((value, columnIndex) => (
                            <td key={columnIndex}>
                              {value === null ? "—" : String(value)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <p>No {activePage} records found.</p>
                )}
              </div>
            )}
          </section>
        )}

        {/* Placeholder for Average / Delete */}
        {isPlaceholderPage && (
          <section className="placeholder-page">
            <div className="placeholder-icon">▤</div>
            <h1>{activePage}</h1>
            <p>The {activePage} interface will be built in the next step.</p>
            <button
              className="back-button"
              onClick={() => setActivePage("Dashboard")}
            >
              ← Back to Dashboard
            </button>
          </section>
        )}
      </main>
    </div>
  );
}

export default App;