import { Router, requestInput } from "@infra/libs/http";
import { checkPermission } from "../../auth/middlewares/auth";
import { TaskPriorityController } from "../controllers/taskPriority.controller";

const router = Router();
const taskPriorityController = new TaskPriorityController();

const priorityValidation = [
  requestInput("name").isLength({ min: 2, max: 50 }).trim(),
  requestInput("description").optional().isLength({ max: 200 }).trim(),
  requestInput("color")
    .optional()
    .matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/),
  requestInput("level").isInt({ min: 1, max: 10 }),
  requestInput("isDefault").optional().isBoolean(),
];

router.get(
  "/",
  checkPermission("task_priorities", "read"),
  taskPriorityController.getPriorities
);
router.post(
  "/",
  checkPermission("task_priorities", "create"),
  priorityValidation,
  taskPriorityController.createPriority
);
router.put(
  "/:id",
  checkPermission("task_priorities", "update"),
  priorityValidation,
  taskPriorityController.updatePriority
);
router.delete(
  "/:id",
  checkPermission("task_priorities", "delete"),
  taskPriorityController.deletePriority
);

export default router;
