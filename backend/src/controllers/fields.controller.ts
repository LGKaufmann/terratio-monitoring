import type { Request, Response } from "express";
import { getFields } from "../services/fields.service";

export async function getFieldsController(req: Request, res: Response) {
  try {
    const fields = await getFields();

    return res.status(200).json(fields);
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: "Error al obtener los lotes.",
    });
  }
}
