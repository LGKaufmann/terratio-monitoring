import { getDB } from "@/lib/db";
import type { Field } from "@/types/fields";

export async function getLocalFields(): Promise<Field[]> {
  const db = await getDB();
  return db.getAll("fields");
}

export async function getFields(): Promise<Field[]> {
  try {
    const response = await fetch("/api/fields", {
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });

    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const fields: Field[] = await response.json();
    const db = await getDB();
    const transaction = db.transaction("fields", "readwrite");
    await Promise.all([
      transaction.store.clear(),
      ...fields.map(field => transaction.store.put(field)),
      transaction.done,
    ]);
    return fields;
  } catch {
    const fields = await getLocalFields();
    if (fields.length > 0) return fields;
    throw new Error("No hay lotes guardados. Conectate para descargarlos.");
  }
}
