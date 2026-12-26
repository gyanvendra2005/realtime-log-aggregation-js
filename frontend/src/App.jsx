import { useEffect, useMemo, useState } from "react";
import { useLogWebSocket } from "./hooks/useLogWebSocket";
import "./styles.css";

const LEVELS = ["INFO", "DEBUG", "WARN", "ERROR"];

function formatTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const time = date.toLocaleTimeString([], { hour12: false });
  return `${time}.${String(date.getMilliseconds()).padStart(3, "0")}`;
}

export default function App() {
  const { logs, connectionState, clearLogs } = useLogWebSocket();
  const [search, setSearch] = useState("");
  const [selectedLevel, setSelectedLevel] = useState("ALL");
  const [selectedService, setSelectedService] = useState("ALL");
  const [paused, setPaused] = useState(false);
  const [frozenLogs, setFrozenLogs] = useState([]);

  useEffect(() => {
    if (!paused) setFrozenLogs(logs);
  }, [logs, paused]);

  const displayedLogs = paused ? frozenLogs : logs;

  const services = useMemo(
    () => [...new Set(logs.map((log) => log.service))].sort(),
    [logs]
  );

  const filteredLogs = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return displayedLogs.filter(
      (log) =>
        (selectedLevel === "ALL" || log.level === selectedLevel) &&
        (selectedService === "ALL" || log.service === selectedService) &&
        (!needle ||
          `${log.message} ${log.service} ${log.level}`
            .toLowerCase()
            .includes(needle))
    );
  }, [displayedLogs, search, selectedLevel, selectedService]);

  const errors = logs.filter((l) => l.level === "ERROR").length;
  const warnings = logs.filter((l) => l.level === "WARN").length;
  const okCount = logs.filter((l) => l.level === "INFO").length;

  return (
    <main className="page">
      <header className="header">
        <h1>PulseLog</h1>
        <span className={`status-${connectionState}`}>{connectionState}</span>
      </header>

      <div className="stats">
        <span>Total: {logs.length}</span>
        <span className="level-info">OK: {okCount}</span>
        <span className="level-warn">Warn: {warnings}</span>
        <span className="level-error">Error: {errors}</span>
        <span>Services: {services.length}</span>
      </div>

      <div className="controls">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search logs..."
        />
        <select
          value={selectedLevel}
          onChange={(e) => setSelectedLevel(e.target.value)}
        >
          <option value="ALL">All levels</option>
          {LEVELS.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>
        <select
          value={selectedService}
          onChange={(e) => setSelectedService(e.target.value)}
        >
          <option value="ALL">All services</option>
          {services.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <button onClick={() => setPaused((p) => !p)}>
          {paused ? "Resume" : "Pause"}
        </button>
        <button onClick={clearLogs}>Clear</button>
      </div>

      <table>
        <thead>
          <tr>
            <th>Timestamp</th>
            <th>Level</th>
            <th>Service</th>
            <th>Message</th>
          </tr>
        </thead>
        <tbody>
          {filteredLogs.length ? (
            filteredLogs.map((log) => (
              <tr key={log.id} className={`log-${log.level.toLowerCase()}`}>
                <td className="time">{formatTime(log.time)}</td>
                <td className="level">{log.level}</td>
                <td className="service">{log.service}</td>
                <td>{log.message}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={4} className="empty">
                No matching logs.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </main>
  );
}