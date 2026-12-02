import { useEffect, useState } from "react";
import { getSites, fetchDevices } from "./api";
import type { Site, Device } from "./api";
import SiteList from "./components/SiteList";
import DeviceTable from "./components/DeviceTable";
import AddDeviceForm from "./components/AddDeviceForm";
import AlertList from "./components/AlertList";

// The devices that were fetched for one request (a site + a refresh count), or why the fetch failed.
interface DevicesResult {
  key: string;
  devices: Device[];
  error: string | null;
}

export default function App() {
  const [sites, setSites] = useState<Site[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  // Bumped after a device is added, so the devices effect below fetches again.
  const [devicesVersion, setDevicesVersion] = useState(0);
  const [devicesResult, setDevicesResult] = useState<DevicesResult | null>(
    null,
  );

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
    const key = `${selectedId}:${devicesVersion}`;
    // A response that arrives after the site changed (or another refresh started) must be ignored.
    let ignore = false;
    fetchDevices(selectedId)
      .then((devices) => {
        if (!ignore) setDevicesResult({ key, devices, error: null });
      })
      .catch((err: Error) => {
        if (!ignore) setDevicesResult({ key, devices: [], error: err.message });
      });
    return () => {
      ignore = true;
    };
  }, [selectedId, devicesVersion]);

  // Loading is derived: it's loading until the result belongs to the site + refresh we are showing.
  const currentKey = `${selectedId}:${devicesVersion}`;
  const devicesLoading = devicesResult?.key !== currentKey;
  const devices = devicesResult?.devices ?? [];
  const devicesError = devicesResult?.error ?? null;

  const selected = sites.find((s) => s.id === selectedId);

  function handleDeviceCreated() {
    setDevicesVersion((v) => v + 1);
    // The sidebar's device count comes from the sites list, so refresh it too (keeps the selected site).
    getSites().then(setSites).catch(console.error);
  }

  function renderDevices() {
    if (devicesLoading) return <p className="message">Loading…</p>;
    if (devicesError)
      return (
        <p className="message message-error" role="alert">
          {devicesError}
        </p>
      );
    if (devices.length === 0)
      return (
        <p className="message">No devices yet. Add the first one above.</p>
      );
    return <DeviceTable devices={devices} />;
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>Site Monitor</h1>
      </header>
      <aside className="sidebar">
        {loading ? (
          <p>Loading…</p>
        ) : (
          <SiteList
            sites={sites}
            selectedId={selectedId}
            onSelect={setSelectedId}
          />
        )}
      </aside>
      <main className="content">
        {selected && (
          <>
            <h2>{selected.name}</h2>
            <section>
              <h3>Devices</h3>
              <AddDeviceForm
                key={selected.id}
                siteId={selected.id}
                onCreated={handleDeviceCreated}
              />
              {renderDevices()}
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
