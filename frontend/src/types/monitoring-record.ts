export type SyncStatus = "pending" | "synced" | "error";
export type Pest = "Chinche" | "Isoca" | "Trips" | "Arañuela" | "Pulgón";

export interface MonitoringRecord {
  id: string;
  fieldId: number;
  pest: Pest;
  count: number;
  observation?: string;
  photo?: Blob;
  createdAt: string;
  status: SyncStatus;
  syncError?: string;
}

export interface ServerMonitoringRecord
  extends Omit<MonitoringRecord, "status" | "syncError" | "photo" | "observation"> {
  observation: string | null;
  photoPath: string | null;
}
