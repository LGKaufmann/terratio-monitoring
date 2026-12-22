"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

function subscribeToConnection(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

export function useOfflineApp() {
  const online = useSyncExternalStore(
    subscribeToConnection,
    () => navigator.onLine,
    () => true,
  );
  const [offlineStatus, setOfflineStatus] = useState<"preparing" | "ready" | "unavailable">("preparing");

  useEffect(() => {
    async function registerWorker() {
      if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) {
        setOfflineStatus("unavailable");
        return;
      }
      try {
        const registration = await navigator.serviceWorker.register("/sw.js");
        const worker = registration.installing ?? registration.waiting;
        if (registration.active) setOfflineStatus("ready");
        else if (worker) {
          const checkState = () => {
            if (worker.state === "activated") setOfflineStatus("ready");
            if (worker.state === "redundant") setOfflineStatus("unavailable");
          };
          worker.addEventListener("statechange", checkState);
          checkState();
        } else {
          setOfflineStatus("unavailable");
        }
      } catch {
        setOfflineStatus(navigator.serviceWorker.controller ? "ready" : "unavailable");
      }
    }

    void registerWorker();
  }, []);

  return { online, offlineStatus };
}
