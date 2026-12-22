"use client";

import { useRef, useState } from "react";
import type { FormEvent } from "react";
import type { Field } from "@/types/fields";
import type { Pest, MonitoringRecord } from "@/types/monitoring-record";

interface MonitoringFormProps {
  fields: Field[];
  suggestedFieldId: number | null;
  onSave: (record: MonitoringRecord) => Promise<void>;
}

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

function createId() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();

  // crypto.randomUUID requiere contexto seguro; getRandomValues funciona en HTTP.
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join("-");
}

const PESTS: Pest[] = ["Chinche", "Isoca", "Trips", "Arañuela", "Pulgón"];

export default function MonitoringForm({
  fields,
  suggestedFieldId,
  onSave,
}: MonitoringFormProps) {
  const [manualFieldId, setManualFieldId] = useState<string | null>(null);

  const savingRef = useRef(false);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedFieldId = manualFieldId !== null && fields.some(field => String(field.id) === manualFieldId)
    ? manualFieldId
    : (suggestedFieldId?.toString() ?? "");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (savingRef.current) return;
    setSaved(false);
    setError(null);

    const form = event.currentTarget;
    const formData = new FormData(form);

    const fieldId = Number(formData.get("fieldId"));
    const pest = formData.get("pest") as Pest;
    const countInput = String(formData.get("count") ?? "");
    const count = Number(countInput);
    const observation = String(formData.get("observation") ?? "").trim();

    const file = formData.get("photo");

    const photo = file instanceof File && file.size > 0 ? file : undefined;

    if (!fields.some(field => field.id === fieldId) || !PESTS.includes(pest)) {
      setError("Elegí un lote y una plaga de la lista.");
      return;
    }
    if (!countInput || !Number.isInteger(count) || count < 0 || count > 50) {
      setError("Ingresá un conteo entero entre 0 y 50.");
      return;
    }
    if (file instanceof File && file.name && !photo) {
      setError("La fotografía está vacía.");
      return;
    }
    if (photo && !PHOTO_TYPES.includes(photo.type)) {
      setError("Elegí una fotografía JPEG, PNG o WebP.");
      return;
    }
    if (photo && photo.size >= MAX_PHOTO_BYTES) {
      setError("La fotografía debe pesar menos de 5 MB.");
      return;
    }

    savingRef.current = true;
    setSaving(true);
    try {
      const record: MonitoringRecord = {
        id: createId(),
        fieldId,
        pest,
        count,
        observation: observation || undefined,
        photo,
        createdAt: new Date().toISOString(),
        status: "pending",
      };
      await onSave(record);
      setSaved(true);

      form.reset();
      setManualFieldId(null);
    } catch (error) {
      console.error(error);
      setError("No se pudo guardar el monitoreo.");
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <h2 className="text-xl font-bold">Nuevo monitoreo</h2>

      <label>
        Lote
        <select
          name="fieldId"
          value={selectedFieldId}
          onChange={e => setManualFieldId(e.target.value)}
          required
        >
          <option value="">Seleccionar lote</option>

          {fields.map(field => (
            <option key={field.id} value={field.id}>
              {field.name}
            </option>
          ))}
        </select>
      </label>

      <div className="grid grid-cols-2 gap-3">
        <label>
          Plaga
          <select name="pest" defaultValue="" required>
            <option value="">Seleccionar plaga</option>

            {PESTS.map(pest => (
              <option key={pest} value={pest}>
                {pest}
              </option>
            ))}
          </select>
        </label>

        <label>
          Conteo
          <input type="number" name="count" min={0} max={50} step={1} required />
        </label>
      </div>

      <label>
        Observación
        <textarea
          name="observation"
          placeholder="Observaciones del monitoreo"
        />
      </label>

      <label>
        Fotografía (opcional)
        <input
          type="file"
          name="photo"
          accept={PHOTO_TYPES.join(",")}
          aria-describedby="photo-help"
          capture="environment"
        />
      </label>

      <p id="photo-help" className="muted">JPEG, PNG o WebP · menos de 5 MB</p>
      {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
      {saved && <p role="status" className="text-sm text-emerald-900">Monitoreo guardado en este dispositivo.</p>}

      <button type="submit" disabled={saving} className="primary w-full">
        {saving ? "Guardando..." : "Guardar monitoreo"}
      </button>
    </form>
  );
}
