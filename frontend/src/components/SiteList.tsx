import type { Site } from "../api";

interface Props {
  sites: Site[];
  selectedId: number | null;
  onSelect: (id: number) => void;
}

export default function SiteList({ sites, selectedId, onSelect }: Props) {
  return (
    <ul className="site-list">
      {sites.map((site) => (
        <li key={site.id}>
          <button
            className={
              site.id === selectedId ? "site-item active" : "site-item"
            }
            onClick={() => onSelect(site.id)}
          >
            <span className="site-name">{site.name}</span>
            <span className="site-meta">
              {site.region} · {site.deviceCount} devices
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
