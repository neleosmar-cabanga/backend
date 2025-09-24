import { Router, requestInput } from "@infra/libs/http";
import { checkPermission } from "../../auth/middlewares/auth";
import { TeamController } from "../controllers/team.controller";

const router = Router();
const teamController = new TeamController();

const teamValidation = [
  requestInput("name").isLength({ min: 2, max: 100 }).trim(),
  requestInput("description").optional().isLength({ max: 500 }).trim(),
  requestInput("color")
    .optional()
    .matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/),
];

const memberValidation = [
  requestInput("teamId").isString().notEmpty(),
  requestInput("userId").isString().notEmpty(),
  requestInput("role").optional().isIn(["ADMIN", "MANAGER", "MEMBER"]),
];

router.get("/", checkPermission("teams", "read"), teamController.getTeams);
router.get("/:id", checkPermission("teams", "read"), teamController.getTeam);
router.post(
  "/",
  checkPermission("teams", "create"),
  teamValidation,
  teamController.createTeam
);
router.put(
  "/:id",
  checkPermission("teams", "update"),
  teamValidation,
  teamController.updateTeam
);
router.delete(
  "/:id",
  checkPermission("teams", "delete"),
  teamController.deleteTeam
);

router.post(
  "/members",
  checkPermission("teams", "update"),
  memberValidation,
  teamController.addMember
);
router.delete(
  "/members/:id",
  checkPermission("teams", "update"),
  teamController.removeMember
);
router.put(
  "/members/:id/role",
  checkPermission("teams", "update"),
  requestInput("role").isIn(["ADMIN", "MANAGER", "MEMBER"]),
  teamController.updateMemberRole
);

export default router;
