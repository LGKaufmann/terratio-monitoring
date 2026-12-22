import type { Request, Response } from "express";
import {
  getMonitoringRecordsByFieldId,
  createMonitoringRecord,
} from "../services/monitoring-records.service";
import { createMonitoringRecordSchema } from "../schemas/monitoring-record.schema";
import { deleteFile } from "../utils/delete-file";

export async function getMonitoringRecordsByFieldIdController(
  req: Request,
  res: Response
) {
  try {
    const fieldId = Number(req.params.id);

    if (!Number.isInteger(fieldId) || fieldId <= 0)
      return res
        .status(400)
        .json({ message: "El id no es un numero entero positivo." });

    const monitoringRecordByFieldId =
      await getMonitoringRecordsByFieldId(fieldId);

    if (monitoringRecordByFieldId === null)
      return res.status(404).json({ message: "El lote no existe." });

    return res.status(200).json(monitoringRecordByFieldId);
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: "Error al obtener los monitoreos",
    });
  }
}

export async function createMonitoringRecordController(
  req: Request,
  res: Response
) {
  const photoPath = req.file?.path ?? null;
  try {
    const result = createMonitoringRecordSchema.safeParse(req.body);

    if (!result.success) {
      await deleteFile(photoPath);
      return res.status(400).json({
        message: "Datos Invalidos",
        errors: result.error.issues,
      });
    }

    const records = await createMonitoringRecord(result.data, photoPath);

    if (records === null) {
      await deleteFile(photoPath);
      return res.status(404).json({
        message: "El lote no existe",
      });
    }

    if ("conflict" in records && records.conflict) {
      await deleteFile(photoPath);
      return res.status(409).json({
        message: "Hubo un conflicto",
      });
    }

    const statusCode = records.created ? 201 : 200;

    if (!records.created) {
      await deleteFile(photoPath);
    }

    return res.status(statusCode).json({
      record: records.record,
      created: records.created,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: "Error interno del servidor",
    });
  }
}
