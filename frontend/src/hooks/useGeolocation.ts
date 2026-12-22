"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

export interface GPSPosition {
  latitude: number;
  longitude: number;
  accuracy: number;
}

const subscribe = () => () => {};
const getAvailabilityError = () => !window.isSecureContext
  ? "El GPS requiere HTTPS en el celular."
  : navigator.geolocation ? null : "El navegador no ofrece ubicación GPS.";

export function useGeolocation() {
  const availabilityError = useSyncExternalStore(subscribe, getAvailabilityError, () => null);
  const [position, setPosition] = useState<GPSPosition | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!window.isSecureContext || !navigator.geolocation) return;
    const watchId = navigator.geolocation.watchPosition(
      result => {
        const newPosition: GPSPosition = {
          latitude: result.coords.latitude,
          longitude: result.coords.longitude,
          accuracy: result.coords.accuracy,
        };
        setPosition(newPosition);
        setError(null);
      },
      error => {
        setError(error.code === 1
          ? "Permiso de ubicación denegado. Podés simular o elegir un lote manualmente."
          : "No se pudo obtener la ubicación.");
        setPosition(null);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, []);

  return { position, error: availabilityError ?? error };
}
