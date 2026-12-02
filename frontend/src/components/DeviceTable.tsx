import type { Device } from "../api";

export function fmtDate(value: string | null): string {
  if (!value) return "—";
  return new Date(value).toLocaleString();
}

export default function DeviceTable({ devices }: { devices: Device[] }) {
  return (
    // The wrapper scrolls sideways on narrow screens so the table stays inside its container.
    <div className="table-scroll">
      <table className="table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Type</th>
            <th>Status</th>
            <th>Last seen</th>
          </tr>
        </thead>
        <tbody>
          {devices.map((d) => (
            <tr key={d.id}>
              <td>{d.name}</td>
              <td>{d.type}</td>
              <td>
                <span className={`badge status-${d.status}`}>{d.status}</span>
              </td>
              <td>{fmtDate(d.lastSeen)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
