import { useEffect, useState } from 'react';
import { loadAlerts } from '../api';
import type { Alert } from '../api';
import { fmtDate } from './DeviceTable';

export default function AlertList({ siteId }: { siteId: number }) {
  const [alerts, setAlerts] = useState<Alert[]>([]);

  useEffect(() => {
    loadAlerts(siteId).then(setAlerts).catch(console.error);
  }, [siteId]);

  return (
    <ul className="alert-list">
      {alerts.map((a) => (
        <li key={a.id} className="alert">
          <span className={`badge sev-${a.severity}`}>{a.severity}</span>
          <div className="alert-body">
            <strong>{a.deviceName}</strong> — {a.message}
            <div className="alert-time">
              {fmtDate(a.createdAt)}
              {a.resolvedAt ? ' · resolved' : ' · open'}
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
