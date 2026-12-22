import { openDB, type DBSchema } from "idb";
import type { Field } from "@/types/fields";
import type { MonitoringRecord, SyncStatus } from "@/types/monitoring-record";

interface TerratioDB extends DBSchema {
  fields: {
    key: number;
    value: Field;
  };
  monitoringRecords: {
    key: string;
    value: MonitoringRecord;
    indexes: {
      "by-status": SyncStatus;
      "by-field": number;
    };
  };
}

export function getDB() {
  return openDB<TerratioDB>("terratio-monitoring", 1, {
    upgrade(db) {
      db.createObjectStore("fields", {
        keyPath: "id",
      });

      // Crear el Object Store de monitoringRecords
      const store = db.createObjectStore("monitoringRecords", {
        keyPath: "id",
      });
      // Crear los índices
      store.createIndex("by-status", "status");
      store.createIndex("by-field", "fieldId");
    },
  });
}
