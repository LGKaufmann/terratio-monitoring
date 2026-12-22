import { Router } from "express";
import { createMonitoringRecordController } from "../controllers/monitoring-records.controller";
import { upload } from "../middlewares/upload.middleware";

const routerMonitoringRecords = Router();

routerMonitoringRecords.post(
  "/",
  upload.single("photo"),
  createMonitoringRecordController
);

export default routerMonitoringRecords;
