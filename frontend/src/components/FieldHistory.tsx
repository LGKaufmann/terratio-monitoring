"use client";

import { useEffect, useState } from "react";
import type { Field } from "@/types/fields";
import type { ServerMonitoringRecord } from "@/types/monitoring-record";
import { getFieldHistory } from "@/services/monitoring-records.service";

type HistoryState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "loaded"; records: ServerMonitoringRecord[] };

export default function FieldHistory({ field }: { field: Field }) {
  const [history, setHistory] = useState<HistoryState>({ status: "loading" });

  useEffect(() => {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 12_000);
    let active = true;

    getFieldHistory(field.id, controller.signal)
      .then(records => {
        if (active) setHistory({ status: "loaded", records });
      })
      .catch(() => {
        if (active) setHistory({ status: "error" });
      })
      .finally(() => window.clearTimeout(timeout));

    return () => {
      active = false;
      controller.abort();
      window.clearTimeout(timeout);
    };
  }, [field.id]);

  if (history.status === "loading") return <p role="status">Cargando historial…</p>;
  if (history.status === "error") return <p role="alert">No se pudo cargar el historial. Volvé a intentar.</p>;
  if (history.records.length === 0) return <p>Todavía no hay monitoreos en este lote.</p>;

  return (
    <ul className="space-y-3">
      {history.records.map(record => (
        <li key={record.id} className="record">
          <p className="font-semibold">{record.pest} · Conteo {record.count}</p>
          <time dateTime={record.createdAt}>{new Date(record.createdAt).toLocaleString("es-AR")}</time>
          {record.observation && <p className="wrap-break-word whitespace-pre-wrap">{record.observation}</p>}
          {record.photoPath && (
            // La foto se sirve directamente desde Express, en el mismo origen.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={`/api/${record.photoPath.replace(/^\/+/, "")}`}
              alt={`Fotografía del monitoreo de ${record.pest}`}
              loading="lazy"
              className="mt-2 max-h-64 max-w-full rounded-lg object-contain"
              onError={event => { event.currentTarget.alt = "Fotografía no disponible"; }}
            />
          )}
        </li>
      ))}
    </ul>
  );
}
