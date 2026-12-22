import { DataTypes } from "sequelize";
import { sequelize } from "../config/database";

const Field = sequelize.define(
  "Field",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    crop: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    geometry: {
      type: DataTypes.JSONB,
      allowNull: false,
    },
  },
  {
    tableName: "fields",
    timestamps: true,
    createdAt: false,
  }
);

export default Field;
