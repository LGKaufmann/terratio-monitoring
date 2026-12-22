import Field from "./field.model";
import MonitoringRecord from "./monitoring-record.model";

Field.hasMany(MonitoringRecord, {
  foreignKey: "fieldId",
  as: "monitoringRecord",
});

MonitoringRecord.belongsTo(Field, {
  foreignKey: "fieldId",
  as: "field",
});

export { Field, MonitoringRecord };
