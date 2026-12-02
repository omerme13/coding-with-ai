import { useEffect, useState } from 'react';
import { getSites, fetchDevices } from './api';
import type { Site, Device } from './api';
import SiteList from './components/SiteList';
import DeviceTable from './components/DeviceTable';
import AlertList from './components/AlertList';

export default function App() {
  const [sites, setSites] = useState<Site[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getSites()
      .then((data) => {
        setSites(data);
        if (data.length > 0) setSelectedId(data[0].id);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (selectedId === null) return;
    fetchDevices(selectedId).then(setDevices).catch(console.error);
  }, [selectedId]);

  const selected = sites.find((s) => s.id === selectedId);

  return (
    <div className="app">
      <header className="app-header">
        <h1>Site Monitor</h1>
      </header>
      <aside className="sidebar">
        {loading ? <p>Loading…</p> : <SiteList sites={sites} selectedId={selectedId} onSelect={setSelectedId} />}
      </aside>
      <main className="content">
        {selected && (
          <>
            <h2>{selected.name}</h2>
            <section>
              <h3>Devices</h3>
              <DeviceTable devices={devices} />
            </section>
            <section>
              <h3>Recent alerts</h3>
              <AlertList siteId={selected.id} />
            </section>
          </>
        )}
      </main>
    </div>
  );
}
