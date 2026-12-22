import app from "./app";
import dotenv from "dotenv";
import { connectDB } from "./config/database";
import migrator from "./config/migrator";
import { seedFields } from "./seeders/fields.seeders";

dotenv.config();

const PORT = Number(process.env.PORT) || 3001;

async function startServer() {
  try {
    await connectDB();

    await migrator.up();

    await seedFields();

    app.listen(PORT, () => {
      console.log(`Escuchando el servidor en el puerto: ${PORT}`);
    });
  } catch (error) {
    console.error("El servidor no pudo iniciarse.", error);

    process.exit(1);
  }
}

startServer();
