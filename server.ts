import { env } from "./src/infra/libs/env";
import { cors } from "./src/infra/libs/cors";
import { antiDOS, antiXSS } from "./src/infra/libs/security";
import { getApp, json, urlencoded } from "./src/infra/libs/http";

import authRoutes from "./src/core/modules/auth/routes/auth.routes";
import userRoutes from "./src/core/modules/users/routes/user.routes";
import teamRoutes from "./src/core/modules/tasks/routes/task.routes";
import taskRoutes from "./src/core/modules/tasks/routes/task.routes";
import commentRoutes from "./src/core/modules/tasks/routes/comment.routes";
import timeEntryRoutes from "./src/core/modules/tasks/routes/timeEntry.routes";
import taskStatusRoutes from "./src/core/modules/tasks/routes/taskStatus.routes";
import taskPriorityRoutes from "./src/core/modules/tasks/routes/taskStatus.routes";

import { errorHandler } from "./src/core/shared/middlewares/errorHandler";
import { authMiddleware } from "./src/core/modules/auth/middlewares/auth";

env();

const app = getApp();
const PORT = process.env.PORT || 3000;

app.use(antiXSS());
app.use(cors());
app.use(antiDOS);
app.use(json({ limit: "10mb" }));
app.use(urlencoded({ extended: true }));

app.use("/api/auth", authRoutes);
app.use("/api/users", authMiddleware, userRoutes);
app.use("/api/teams", authMiddleware, teamRoutes);
app.use("/api/tasks", authMiddleware, taskRoutes);
app.use("/api/comments", authMiddleware, commentRoutes);
app.use("/api/time-entries", authMiddleware, timeEntryRoutes);
app.use("/api/task-statuses", authMiddleware, taskStatusRoutes);
app.use("/api/task-priorities", authMiddleware, taskPriorityRoutes);

app.get("/health", (req, res) => {
  res.json({ status: "OK", timestamp: new Date().toISOString() });
});

app.use(errorHandler);

app.use("*", (req, res) => {
  res.status(404).json({ message: "Route not found" });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

export default app;
