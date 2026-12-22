"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import FieldHistory from "@/components/FieldHistory";
import GPSimulator from "@/components/GPSimulator";
import MonitoringForm from "@/components/MonitoringForm";
import { TEST_POSITIONS } from "@/constants/test-positions";
import { useGeolocation, type GPSPosition } from "@/hooks/useGeolocation";
import { useOfflineApp } from "@/hooks/useOfflineApp";
import { getFields } from "@/services/fields.service";
import { getLocalMonitoringRecords, saveMonitoringRecord, syncMonitoringRecords } from "@/services/monitoring-records.service";
import type { Field } from "@/types/fields";
import type { MonitoringRecord, SyncStatus } from "@/types/monitoring-record";
import { detectField, relocateFields } from "@/utils/geo";

const FieldMap = dynamic(() => import("@/components/FieldMap"), {
  ssr: false,
  loading: () => <p className="map-frame grid place-items-center">Cargando mapa…</p>,
});

const statusLabels: Record<SyncStatus, string> = {
  pending: "Pendiente",
  synced: "Sincronizado",
  error: "Error",
};

export default function Home() {
  const [fields, setFields] = useState<Field[]>([]);
  const [fieldState, setFieldState] = useState<"loading" | "ready" | "error">("loading");
  const [simulatedPosition, setSimulatedPosition] = useState<GPSPosition | null>(null);
  const [relocatedFields, setRelocatedFields] = useState<Field[] | null>(null);
  const [selectedFieldId, setSelectedFieldId] = useState<number | null>(null);
  const [records, setRecords] = useState<MonitoringRecord[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState(false);
  const [mapVersion, setMapVersion] = useState(0);
  const [historyVersion, setHistoryVersion] = useState(0);
  const { online, offlineStatus } = useOfflineApp();
  const { position: realPosition, error: gpsError } = useGeolocation();

  const refreshFields = useCallback(async () => {
    try {
      setFields(await getFields());
      setFieldState("ready");
      setMapVersion(version => version + 1);
    } catch {
      setFieldState("error");
    }
  }, []);

  const refreshRecords = useCallback(async (followUp = false) => {
    try {
      if (navigator.onLine) {
        setSyncing(true);
        await syncMonitoringRecords({ followUp });
        setHistoryVersion(version => version + 1);
      }
      setRecords(await getLocalMonitoringRecords());
      setSyncError(false);
    } catch {
      setSyncError(true);
    } finally {
      setSyncing(false);
    }
  }, []);

  useEffect(() => {
    function onOnline() {
      void refreshFields();
      void refreshRecords(true);
    }

    function onVisible() {
      if (document.visibilityState === "visible") void refreshRecords();
    }

    // También carga la cola cuando se abre directamente sin conexión.
    void Promise.resolve().then(() => {
      void refreshFields();
      void refreshRecords();
    });
    window.addEventListener("online", onOnline);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("online", onOnline);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refreshFields, refreshRecords]);

  async function handleSaveRecord(record: MonitoringRecord) {
    await saveMonitoringRecord(record);
    setRecords(previous => [record, ...previous.filter(item => item.id !== record.id)]);
    if (navigator.onLine) void refreshRecords(true);
  }

  function handleRelocate() {
    if (!realPosition) return;
    setRelocatedFields(relocateFields(fields, realPosition));
    setMapVersion(version => version + 1);
    setSimulatedPosition(null);
  }

  const position = simulatedPosition ?? realPosition;
  const activeFields = relocatedFields ?? fields;
  const detection = detectField(activeFields, position);
  const selectedField = fields.find(field => field.id === selectedFieldId);
  const pendingCount = records.filter(record => record.status !== "synced").length;

  const detectionMessages = {
    "no-position": "Esperando posición GPS",
    inside: `Lote actual · ${detection.field?.name}`,
    ambiguous: "Ubicación imprecisa. Seleccioná el lote manualmente.",
    outside: "Estás fuera de los lotes",
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <header className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Terratio Monitoring</h1>
          {offlineStatus === "ready" && fields.length > 0 && <p className="muted">Lista para usar sin conexión</p>}
          {offlineStatus === "preparing" && <p className="muted">Preparando acceso sin conexión…</p>}
          {offlineStatus === "unavailable" && <p className="muted">Reapertura sin conexión no disponible</p>}
        </div>
        <span role="status" className={`badge ${online ? "badge-green" : "badge-amber"}`}>
          {online ? "Con conexión" : "Sin conexión"}
        </span>
      </header>

      <div className="grid items-start gap-4 lg:grid-cols-[1.25fr_1fr]">
        <div className="min-w-0 space-y-4">
          <section className="panel" aria-labelledby="map-heading">
            <h2 id="map-heading">Mapa de lotes</h2>
            {fieldState === "loading" && <p role="status">Cargando lotes…</p>}
            {fieldState === "error" && (
              <div className="space-y-2">
                <p role="alert">No hay lotes disponibles. Conectate para descargarlos.</p>
                <button onClick={() => void refreshFields()}>Reintentar descarga</button>
              </div>
            )}
            {fieldState === "ready" && fields.length === 0 && <p>No hay lotes en el servidor.</p>}
            {fields.length > 0 && (
              <>
                <div>
                  <p className="font-semibold">{detectionMessages[detection.status]}</p>
                  {detection.status === "ambiguous" && (
                    <p className="muted">Lotes posibles · {detection.candidates.map(field => field.name).join(", ")}</p>
                  )}
                  <p className="muted">
                    {simulatedPosition ? "GPS simulado" : "GPS real"}
                    {position && ` · precisión ±${Math.round(position.accuracy)} m`}
                    {relocatedFields && " · lotes trasladados"}
                  </p>
                  {!simulatedPosition && gpsError && <p className="muted">{gpsError}</p>}
                </div>
                <FieldMap key={mapVersion} fields={activeFields} position={position} selectedFieldId={selectedFieldId} onSelect={setSelectedFieldId} />
                <div className="flex flex-wrap gap-2" aria-label="Seleccionar lote para ver historial">
                  {fields.map(field => (
                    <button key={field.id} onClick={() => setSelectedFieldId(field.id)} aria-pressed={field.id === selectedFieldId}>
                      {field.name} · {field.crop}
                    </button>
                  ))}
                </div>
                <details className="space-y-3 border-t border-slate-200 pt-3">
                  <summary className="cursor-pointer font-semibold">Simulación y traslado</summary>
                  <div className="flex flex-wrap gap-2">
                    {TEST_POSITIONS.map(test => (
                      <button key={test.label} onClick={() => setSimulatedPosition(test.position)} aria-pressed={simulatedPosition === test.position}>
                        {test.label}
                      </button>
                    ))}
                    <button onClick={() => setSimulatedPosition(null)} disabled={!simulatedPosition}>Volver al GPS real</button>
                  </div>
                  <GPSimulator onApply={setSimulatedPosition} />
                  <div className="flex flex-wrap gap-2">
                    <button onClick={handleRelocate} disabled={!realPosition}>Trasladar lotes a mi ubicación</button>
                    <button onClick={() => {
                      setRelocatedFields(null);
                      setMapVersion(version => version + 1);
                    }} disabled={!relocatedFields}>Restaurar lotes originales</button>
                  </div>
                </details>
              </>
            )}
          </section>

          <section className="panel" aria-labelledby="history-heading">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="history-heading">Historial{selectedField && ` · ${selectedField.name}`}</h2>
              {online && selectedField && (
                <button onClick={() => setHistoryVersion(version => version + 1)}>Actualizar historial</button>
              )}
            </div>
            {!selectedField && <p>Seleccioná un lote en el mapa o en la lista.</p>}
            {selectedField && !online && <p role="status">El historial del servidor necesita conexión. Tus cargas guardadas siguen disponibles en esta pantalla.</p>}
            {selectedField && online && <FieldHistory key={`${selectedField.id}-${historyVersion}`} field={selectedField} />}
          </section>
        </div>

        <div className="min-w-0 space-y-4">
          {fields.length > 0 && (
            <section className="panel">
              <MonitoringForm fields={fields} suggestedFieldId={detection.field?.id ?? null} onSave={handleSaveRecord} />
            </section>
          )}

          <section className="panel" aria-labelledby="records-heading">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="records-heading">Cargas en este dispositivo</h2>
              <button disabled={!online || syncing || (pendingCount === 0 && !syncError)} onClick={() => void refreshRecords()}>
                {syncing ? "Sincronizando…" : "Sincronizar ahora"}
              </button>
            </div>
            <p role="status" className="muted">{pendingCount} por sincronizar</p>
            {syncError && <p role="alert">No se pudo leer o actualizar la cola local. Volvé a intentar.</p>}
            {records.length === 0 && <p>Todavía no hay cargas guardadas.</p>}
            <ul className="space-y-2">
              {[...records].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)).map(record => (
                <li className="record" key={record.id}>
                  <div className="flex flex-wrap justify-between gap-2">
                    <p className="font-semibold">{fields.find(field => field.id === record.fieldId)?.name ?? `Lote ${record.fieldId}`}</p>
                    <span className={`badge ${record.status === "synced" ? "badge-green" : "badge-amber"}`}>{statusLabels[record.status]}</span>
                  </div>
                  <p>{record.pest} · Conteo {record.count}{record.photo && " · Con foto"}</p>
                  <time dateTime={record.createdAt}>{new Date(record.createdAt).toLocaleString("es-AR")}</time>
                  {record.syncError && <p className="mt-1 text-sm text-amber-900">{record.syncError}</p>}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </main>
  );
}
