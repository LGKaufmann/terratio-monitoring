import express from "express";
import cors from "cors";
import routerFields from "./routes/fields.routes";
import routerMonitoringRecords from "./routes/monitoring-records.routes";
import { errorHandler } from "./middlewares/error.middleware";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    message: "Terratio API is running",
  });
});

app.use("/fields", routerFields);
app.use("/monitoring-records", routerMonitoringRecords);

app.use(
  "/uploads",
  express.static("uploads", {
    index: false,
    dotfiles: "deny",
    setHeaders: res => {
      res.setHeader("X-Content-Type-Options", "nosniff");
    },
  })
);

app.use(errorHandler);

export default app;
