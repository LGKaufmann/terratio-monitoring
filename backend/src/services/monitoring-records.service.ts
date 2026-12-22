import { Field, MonitoringRecord } from "../models";
import type { CreateMonitoringRecordInput } from "../schemas/monitoring-record.schema";
import { comparePhotos } from "../utils/compare-photos";

export async function getMonitoringRecordsByFieldId(fieldId: number) {
  const field = await Field.findByPk(fieldId);

  if (!field) {
    return null;
  }

  const monitoringRecordById = await MonitoringRecord.findAll({
    order: [["createdAt", "DESC"]],
    where: {
      fieldId,
    },
  });

  return monitoringRecordById;
}

export async function createMonitoringRecord(
  data: CreateMonitoringRecordInput,
  photoPath: string | null
) {
  const field = await Field.findByPk(data.fieldId);

  if (!field) return null;

  const [record, created] = await MonitoringRecord.findOrCreate({
    where: {
      id: data.id,
    },
    defaults: {
      ...data,
      photoPath,
      createdAt: new Date(data.createdAt),
    },
  });

  if (!created) {
    const storedPhotoPath = record.get("photoPath") as string | null;
    const storedDate = record.get("createdAt") as Date;
    const incomingDate = new Date(data.createdAt);

    const samePhoto = await comparePhotos(storedPhotoPath, photoPath);

    const hasConflict =
      record.get("count") !== data.count ||
      record.get("pest") !== data.pest ||
      record.get("fieldId") !== data.fieldId ||
      record.get("observation") !== (data.observation ?? null) ||
      storedDate.getTime() !== incomingDate.getTime() ||
      !samePhoto;

    if (hasConflict) {
      return { conflict: true };
    }
  }

  return { record, created };
}
