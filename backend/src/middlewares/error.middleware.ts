import type { ErrorRequestHandler } from "express";
import multer from "multer";
import { UnsupportedImageTypeError } from "../utils/errors";

export const errorHandler: ErrorRequestHandler = (error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === "LIMIT_FILE_SIZE") {
      return res.status(413).json({
        message: "Archivo demasiado grande.",
      });
    }

    return res.status(400).json({
      message: "Error al procesar el archivo.",
    });
  }

  if (error instanceof UnsupportedImageTypeError) {
    return res.status(415).json({
      message: "Tipo de archivo no soportado.",
    });
  }

  console.error(error);

  return res.status(500).json({
    message: "Error inesperado.",
  });
};
