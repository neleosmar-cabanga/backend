import { Router, requestInput } from "@infra/libs/http";
import { checkPermission } from "../../auth/middlewares/auth";
import { TimeEntryController } from "../controllers/timeEntry.controller";

const router = Router();
const timeEntryController = new TimeEntryController();

const timeEntryValidation = [
  requestInput("hours").isFloat({ min: 0.1, max: 24 }),
  requestInput("date").isISO8601(),
  requestInput("taskId").isString().notEmpty(),
  requestInput("description").optional().isLength({ max: 500 }).trim(),
];

router.get(
  "/",
  checkPermission("time_entries", "read"),
  timeEntryController.getTimeEntries
);
router.post(
  "/",
  checkPermission("time_entries", "create"),
  timeEntryValidation,
  timeEntryController.createTimeEntry
);
router.put(
  "/:id",
  checkPermission("time_entries", "update"),
  timeEntryValidation,
  timeEntryController.updateTimeEntry
);
router.delete(
  "/:id",
  checkPermission("time_entries", "delete"),
  timeEntryController.deleteTimeEntry
);
router.get(
  "/report",
  checkPermission("time_entries", "read"),
  timeEntryController.getTimeReport
);

export default router;
