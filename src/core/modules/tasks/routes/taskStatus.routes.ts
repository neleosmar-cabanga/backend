import { Router, requestInput } from "@infra/libs/http";
import { checkPermission } from "../../auth/middlewares/auth";
import { TaskStatusController } from "../controllers/taskStatus.controller";

const router = Router();
const taskStatusController = new TaskStatusController();

const statusValidation = [
  requestInput("name").isLength({ min: 2, max: 50 }).trim(),
  requestInput("description").optional().isLength({ max: 200 }).trim(),
  requestInput("color")
    .optional()
    .matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/),
  requestInput("order").optional().isInt({ min: 0 }),
  requestInput("isDefault").optional().isBoolean(),
];

router.get(
  "/",
  checkPermission("task_statuses", "read"),
  taskStatusController.getStatuses
);
router.post(
  "/",
  checkPermission("task_statuses", "create"),
  statusValidation,
  taskStatusController.createStatus
);
router.put(
  "/:id",
  checkPermission("task_statuses", "update"),
  statusValidation,
  taskStatusController.updateStatus
);
router.delete(
  "/:id",
  checkPermission("task_statuses", "delete"),
  taskStatusController.deleteStatus
);

export default router;
