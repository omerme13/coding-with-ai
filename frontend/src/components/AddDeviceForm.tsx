import { useState } from "react";
import type { FormEvent } from "react";
import {
  ApiError,
  createDevice,
  DEFAULT_DEVICE_STATUS,
  DEVICE_STATUSES,
  DEVICE_TYPES,
  NAME_MAX_LENGTH,
} from "../api";
import type { DeviceStatus, DeviceType } from "../api";

const GENERIC_SUBMIT_ERROR = "Could not add the device. Please try again.";

interface Props {
  siteId: number;
  onCreated: () => void;
}

export default function AddDeviceForm({ siteId, onCreated }: Props) {
  const [name, setName] = useState("");
  const [type, setType] = useState<DeviceType>(DEVICE_TYPES[0]);
  const [status, setStatus] = useState<DeviceStatus>(DEFAULT_DEVICE_STATUS);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  const fieldErrors = error?.fields ?? {};
  // Errors without a field (not found, duplicate name, network) go in a banner.
  const bannerError =
    error && Object.keys(fieldErrors).length === 0 ? error.message : null;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await createDevice({ siteId, name, type, status });
      setName("");
      onCreated();
    } catch (err) {
      setError(
        err instanceof ApiError ? err : new ApiError(GENERIC_SUBMIT_ERROR),
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="device-form" onSubmit={handleSubmit} noValidate>
      <label className="form-field">
        Name
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={NAME_MAX_LENGTH}
          aria-invalid={Boolean(fieldErrors.name)}
          disabled={submitting}
        />
        {fieldErrors.name && (
          <span className="field-error">{fieldErrors.name}</span>
        )}
      </label>

      <label className="form-field">
        Type
        <select
          value={type}
          onChange={(e) => setType(e.target.value as DeviceType)}
          aria-invalid={Boolean(fieldErrors.type)}
          disabled={submitting}
        >
          {DEVICE_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        {fieldErrors.type && (
          <span className="field-error">{fieldErrors.type}</span>
        )}
      </label>

      <label className="form-field">
        Status
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as DeviceStatus)}
          aria-invalid={Boolean(fieldErrors.status)}
          disabled={submitting}
        >
          {DEVICE_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        {fieldErrors.status && (
          <span className="field-error">{fieldErrors.status}</span>
        )}
      </label>

      {bannerError && (
        <p className="message message-error form-banner" role="alert">
          {bannerError}
        </p>
      )}

      <button type="submit" className="btn form-submit" disabled={submitting}>
        {submitting ? "Saving…" : "Add device"}
      </button>
    </form>
  );
}
