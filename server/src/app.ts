import express from "express";
import cors from "cors";
import apiRouter from "@src/routes/index";
import path from "path";

const app = express();

// enable CORS and explicitly allow Authorization header and credentials
app.use(
  cors({
    origin: true,
    credentials: true,
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "X-Requested-With",
      "X-Authorization",
      "x-authorization",
      "X-Organization-Slug",
      "x-organization-slug",
      "X-Selected-Organization-Id",
      "x-selected-organization-id",
    ],
    exposedHeaders: ["Authorization", "X-Authorization", "X-Organization-Slug", "x-organization-slug", "X-Selected-Organization-Id", "x-selected-organization-id"],
  }),
);
app.use(express.json({ limit: "15mb" }));
app.use(express.urlencoded({ limit: "15mb", extended: true }));
// serve uploaded files
const uploadsDir = path.join(__dirname, "..", "uploads");
app.use("/uploads", express.static(uploadsDir));

app.use("/api", apiRouter);

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Server running",
  });
});

export default app;
