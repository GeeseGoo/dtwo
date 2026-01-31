import express, { NextFunction, Request, Response } from "express";
import cors from "cors";
import { settingsRouter } from "./routes/settings";

const app = express();
const port = Number(process.env.PORT ?? 8080);

app.use(cors());
app.use(express.json({ limit: "1mb" }));

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/settings", settingsRouter);

app.use((error: Error, _req: Request, res: Response, _next: NextFunction) => {
  if (error instanceof SyntaxError && "body" in error) {
    return res.status(400).json({ message: "Invalid JSON payload" });
  }

  console.error(error);
  return res.status(500).json({ message: "Internal server error" });
});

app.listen(port, () => {
  console.log(`API listening on :${port}`);
});
