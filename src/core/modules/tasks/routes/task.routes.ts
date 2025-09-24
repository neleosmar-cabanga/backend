import { Router, requestInput } from "@infra/libs/http";
import { checkPermission } from "../../auth/middlewares/auth";
import { TaskController } from "../controllers/task.controller";

const router = Router();
const taskController = new TaskController();

const taskValidation = [
  requestInput("title").isLength({ min: 3, max: 200 }).trim(),
  requestInput("description").optional().isLength({ max: 2000 }).trim(),
  requestInput("estimatedHours").optional().isFloat({ min: 0 }),
  requestInput("statusId").isString().notEmpty(),
  requestInput("priorityId").isString().notEmpty(),
];

router.get("/", checkPermission("tasks", "read"), taskController.getTasks);
router.get("/:id", checkPermission("tasks", "read"), taskController.getTask);
router.post(
  "/",
  checkPermission("tasks", "create"),
  taskValidation,
  taskController.createTask
);
router.put(
  "/:id",
  checkPermission("tasks", "update"),
  taskValidation,
  taskController.updateTask
);
router.delete(
  "/:id",
  checkPermission("tasks", "delete"),
  taskController.deleteTask
);


// Observadores
router.post(
  "/observers",
  checkPermission("tasks", "update"),
  taskController.addObserver
);
router.delete(
  "/observers/:id",
  checkPermission("tasks", "update"),
  taskController.removeObserver
);

export default router;
