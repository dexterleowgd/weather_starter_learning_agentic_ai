import { useState } from 'react';
import type { FormEvent } from 'react';
import { useStore } from '../state/store';
import { LocationIcon, PlusIcon } from './icons';

const GEOLOCATION_OPTIONS: PositionOptions = {
  enableHighAccuracy: true,
  maximumAge: 60_000,
  timeout: 10_000,
};

function geolocationErrorMessage(error: GeolocationPositionError): string {
  switch (error.code) {
    case error.PERMISSION_DENIED:
      return 'Location access was denied. Allow it in your browser settings and try again.';
    case error.POSITION_UNAVAILABLE:
      return 'Your location is unavailable. Check your device location settings and try again.';
    case error.TIMEOUT:
      return 'Finding your location took too long. Please try again.';
    default:
      return 'Could not determine your location. Please try again.';
  }
}

export function AddLocationForm() {
  const { isAdding, setAdding, create } = useStore();
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [locating, setLocating] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const cancel = () => {
    setLatitude('');
    setLongitude('');
    setSubmitError(null);
    setAdding(false);
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setSubmitError(null);
    try {
      await create({ latitude: Number(latitude), longitude: Number(longitude) });
      setLatitude('');
      setLongitude('');
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Could not add location');
    } finally {
      setSubmitting(false);
    }
  };

  const useCurrentLocation = () => {
    setSubmitError(null);

    if (!navigator.geolocation) {
      setSubmitError(
        'Location is not available in this browser. Use localhost or HTTPS, or enter coordinates.',
      );
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude: detectedLatitude, longitude: detectedLongitude } = position.coords;

        void create({ latitude: detectedLatitude, longitude: detectedLongitude })
          .catch((err: unknown) => {
            setSubmitError(err instanceof Error ? err.message : 'Could not add your location');
          })
          .finally(() => setLocating(false));
      },
      (error) => {
        setSubmitError(geolocationErrorMessage(error));
        setLocating(false);
      },
      GEOLOCATION_OPTIONS,
    );
  };

  const locationButton = (
    <button
      type="button"
      onClick={useCurrentLocation}
      disabled={locating || submitting}
      aria-busy={locating}
      className="flex w-full items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/[0.07] px-3 py-2.5 text-sm font-medium text-white/85 backdrop-blur-xl hover:bg-white/[0.12] disabled:cursor-wait disabled:opacity-60"
    >
      <LocationIcon className="h-4 w-4" />
      <span>{locating ? 'Finding your location…' : 'Use my location'}</span>
    </button>
  );

  if (!isAdding) {
    return (
      <div className="grid gap-2">
        <button
          type="button"
          onClick={() => {
            setSubmitError(null);
            setAdding(true);
          }}
          disabled={locating}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/[0.07] px-3 py-2.5 text-sm font-medium text-white/85 backdrop-blur-xl hover:bg-white/[0.12] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <PlusIcon />
          <span>Add Location</span>
        </button>
        {locationButton}
        {submitError && (
          <p
            role="alert"
            className="rounded-md border border-red-300/30 bg-red-500/15 px-2.5 py-1.5 text-xs text-red-100"
          >
            {submitError}
          </p>
        )}
      </div>
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      className="grid gap-2.5 rounded-2xl border border-white/15 bg-white/[0.1] p-3 backdrop-blur-xl"
    >
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/60">
        New coordinate
      </p>
      {locationButton}
      <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.12em] text-white/40">
        <span className="h-px flex-1 bg-white/10" />
        <span>or enter coordinates</span>
        <span className="h-px flex-1 bg-white/10" />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <label className="grid gap-1">
          <span className="text-[11px] text-white/60">Latitude</span>
          <input
            type="number"
            step="any"
            value={latitude}
            onChange={(e) => setLatitude(e.target.value)}
            placeholder="1.3508"
            required
            className="rounded-md border border-white/15 bg-white/10 px-2 py-1.5 text-sm text-white placeholder:text-white/40"
          />
        </label>
        <label className="grid gap-1">
          <span className="text-[11px] text-white/60">Longitude</span>
          <input
            type="number"
            step="any"
            value={longitude}
            onChange={(e) => setLongitude(e.target.value)}
            placeholder="103.8390"
            required
            className="rounded-md border border-white/15 bg-white/10 px-2 py-1.5 text-sm text-white placeholder:text-white/40"
          />
        </label>
      </div>
      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={cancel}
          disabled={locating}
          className="rounded-md px-2.5 py-1.5 text-xs font-medium text-white/70 hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting || locating}
          className="rounded-md bg-white/90 px-3 py-1.5 text-xs font-semibold text-slate-900 hover:bg-white disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? 'Adding…' : 'Add'}
        </button>
      </div>
      {submitError && (
        <p
          role="alert"
          className="rounded-md border border-red-300/30 bg-red-500/15 px-2.5 py-1.5 text-xs text-red-100"
        >
          {submitError}
        </p>
      )}
    </form>
  );
}
