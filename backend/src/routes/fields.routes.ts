import { Router } from "express";
import { getFieldsController } from "../controllers/fields.controller";
import { getMonitoringRecordsByFieldIdController } from "../controllers/monitoring-records.controller";

const routerFields = Router();

routerFields.get("/", getFieldsController);

routerFields.get(
  "/:id/monitoring-records",
  getMonitoringRecordsByFieldIdController
);

export default routerFields;
