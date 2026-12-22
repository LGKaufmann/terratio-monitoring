import { DataTypes } from "sequelize";
import { sequelize } from "../config/database";

const MonitoringRecord = sequelize.define(
  "MonitoringRecord",
  {
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      allowNull: false,
    },
    fieldId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: "fields",
        key: "id",
      },
    },
    pest: {
      type: DataTypes.ENUM("Chinche", "Isoca", "Trips", "Arañuela", "Pulgón"),
      allowNull: false,
    },
    count: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        min: 0,
        max: 50,
      },
    },
    observation: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    photoPath: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    createdAt: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    receivedAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: "monitoring_records",
    timestamps: false,
  }
);

export default MonitoringRecord;
