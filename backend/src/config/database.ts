import { Sequelize } from "sequelize";
import dotenv from "dotenv";

dotenv.config();

const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  throw new Error("DATABASE_URL no está configurada");
}

const sequelize = new Sequelize(`${DATABASE_URL}`, {
  dialect: "postgres",
  logging: false,
});

async function connectDB() {
  try {
    await sequelize.authenticate();
    console.log("Conexión exitosa a PostgreSQL");
  } catch (error) {
    console.error("No se pudo conectar a la DB.", error);
    throw error;
  }
}

export { sequelize, connectDB };
