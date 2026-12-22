"use client";
import type { FormEvent } from "react";
import type { GPSPosition } from "@/hooks/useGeolocation";

interface GPSimulatorProps {
  onApply: (position: GPSPosition) => void;
}

export default function GPSimulator({ onApply }: GPSimulatorProps) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);

    const latitude = Number(formData.get("latitude"));
    const longitude = Number(formData.get("longitude"));
    const accuracy = Number(formData.get("accuracy"));

    const position = {
      latitude,
      longitude,
      accuracy,
    };

    onApply(position);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <h2 className="font-bold">Simular ubicación manualmente</h2>

      <div className="grid gap-2 sm:grid-cols-3">
        <label>
          Latitud
          <input
            name="latitude"
            type="number"
            step="any"
            min={-90}
            max={90}
            required
            placeholder="Latitud"
          />
        </label>

        <label>
          Longitud
          <input
            name="longitude"
            type="number"
            step="any"
            min={-180}
            max={180}
            required
            placeholder="Longitud"
          />
        </label>

        <label>
          Precisión (metros)
          <input
            name="accuracy"
            type="number"
            step="any"
            min={0}
            required
            placeholder="Precisión"
          />
        </label>
      </div>
      <button type="submit">Aplicar ubicación</button>
    </form>
  );
}
