import type { MonitoringRecord } from "@/types/monitoring-record";

type SyncDependencies = {
  getRecords: () => Promise<MonitoringRecord[]>;
  saveRecord: (record: MonitoringRecord) => Promise<void>;
  send: (data: FormData) => Promise<Response>;
  isOnline: () => boolean;
  withLock: (task: () => Promise<void>) => Promise<void>;
};

function toFormData(record: MonitoringRecord) {
  const data = new FormData();
  data.set("id", record.id);
  data.set("fieldId", String(record.fieldId));
  data.set("pest", record.pest);
  data.set("count", String(record.count));
  data.set("createdAt", record.createdAt);

  if (record.observation !== undefined) data.set("observation", record.observation);
  if (record.photo) data.set("photo", record.photo);

  return data;
}

export function createMonitoringSync({
  getRecords,
  saveRecord,
  send,
  isOnline,
  withLock,
}: SyncDependencies) {
  let running: Promise<void> | undefined;
  let runAgain = false;

  async function syncQueue() {
    if (!isOnline()) return;
    const records = await getRecords();

    for (const record of records) {
      if (record.status === "synced") continue;
      if (!isOnline()) break;

      let response: Response;
      let body: string;
      try {
        response = await send(toFormData(record));
        body = await response.text();
      } catch {
        await saveRecord({
          ...record,
          status: "pending",
          syncError: "Se interrumpió la conexión con el servidor. Podés reintentar.",
        });
        break;
      }

      const accepted = response.status === 200 || response.status === 201;
      let status: MonitoringRecord["status"] = "error";
      let syncError: string | undefined = `El servidor rechazó el envío (HTTP ${response.status}).`;

      if (accepted) {
        try {
          const result = JSON.parse(body);
          if (result?.record?.id === record.id) {
            status = "synced";
            syncError = undefined;
          }
        } catch {
          // Una respuesta incompleta o inválida no confirma el UUID.
        }
        if (status === "error") syncError = "El servidor no confirmó el UUID del monitoreo.";
      }

      await saveRecord({ ...record, status, syncError });
    }
  }

  return function sync({ followUp = false } = {}) {
    if (running) {
      runAgain ||= followUp;
      return running;
    }

    running = Promise.resolve().then(async () => {
      try {
        do {
          runAgain = false;
          await withLock(syncQueue);
        } while (runAgain && isOnline());
      } finally {
        running = undefined;
      }
    });
    return running;
  };
}
