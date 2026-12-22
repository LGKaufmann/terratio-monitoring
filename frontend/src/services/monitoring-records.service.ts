import { getDB } from "@/lib/db";
import { createMonitoringSync } from "@/services/monitoring-sync";
import type { MonitoringRecord, ServerMonitoringRecord } from "@/types/monitoring-record";

export async function saveMonitoringRecord(record: MonitoringRecord): Promise<void> {
  const db = await getDB();
  await db.put("monitoringRecords", record);
}

export async function getLocalMonitoringRecords(): Promise<MonitoringRecord[]> {
  const db = await getDB();
  return db.getAll("monitoringRecords");
}

export const syncMonitoringRecords = createMonitoringSync({
  getRecords: getLocalMonitoringRecords,
  saveRecord: saveMonitoringRecord,
  isOnline: () => navigator.onLine,
  withLock: async task => {
    if (navigator.locks) await navigator.locks.request("terratio-monitoring-sync", task);
    else await task();
  },
  send: data => fetch("/api/monitoring-records", {
    method: "POST",
    body: data,
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
  }),
});

export async function getFieldHistory(fieldId: number, signal: AbortSignal) {
  const response = await fetch(`/api/fields/${fieldId}/monitoring-records`, {
    cache: "no-store",
    signal,
  });

  if (!response.ok) throw new Error(`HTTP ${response.status}`);

  const records: ServerMonitoringRecord[] = await response.json();
  return records.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}
