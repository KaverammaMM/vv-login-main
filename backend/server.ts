import express from "express";
import mongoose from "mongoose";
import authRoutes from "./routes/auth";

const app = express();
const port = Number(Bun.env.PORT) || 3000;
const frontendOrigin = Bun.env.FRONTEND_ORIGIN;

app.use((req, res, next) => {
  const origin = req.get("Origin");
  if (frontendOrigin && origin === frontendOrigin) {
    res.header("Access-Control-Allow-Origin", frontendOrigin);
    res.header("Vary", "Origin");
    res.header("Access-Control-Allow-Headers", "Content-Type");
    res.header("Access-Control-Allow-Methods", "GET, POST, PATCH, DELETE, OPTIONS");
  }

  if (req.method === "OPTIONS") {
    res.sendStatus(frontendOrigin && origin !== frontendOrigin ? 403 : 204);
    return;
  }
  next();
});

app.use(express.json());
app.use("/api", authRoutes);

const mongoUri = Bun.env.MONGODB_URI;
if (!mongoUri) {
  throw new Error("MONGODB_URI is missing. Add it to the root .env file.");
}

try {
  await mongoose.connect(mongoUri);
  console.log("Connected to MongoDB Atlas");
  app.listen(port, () => {
    console.log(`VV Login API is running at http://localhost:${port}`);
  });
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error("Could not connect to MongoDB:", message);
  throw error;
}
