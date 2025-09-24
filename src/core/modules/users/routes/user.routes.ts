import { Router, requestInput } from "@infra/libs/http";
import { checkPermission } from "../../auth/middlewares/auth";
import { UserController } from "../controllers/user.controller";

const router = Router();
const userController = new UserController();

const userValidation = [
  requestInput("email").isEmail().normalizeEmail(),
  requestInput("username").isLength({ min: 3, max: 20 }).trim(),
  requestInput("firstName").isLength({ min: 2, max: 50 }).trim(),
  requestInput("lastName").isLength({ min: 2, max: 50 }).trim(),
];

const createUserValidation = [
  ...userValidation,
  requestInput("password").isLength({ min: 6 }),
];

const updateUserValidation = [
  requestInput("email").optional().isEmail().normalizeEmail(),
  requestInput("username").optional().isLength({ min: 3, max: 20 }).trim(),
  requestInput("firstName").optional().isLength({ min: 2, max: 50 }).trim(),
  requestInput("lastName").optional().isLength({ min: 2, max: 50 }).trim(),
  requestInput("isActive").optional().isBoolean(),
];

const passwordValidation = [
  requestInput("currentPassword").notEmpty(),
  requestInput("newPassword").isLength({ min: 6 }),
];

router.get("/profile", userController.getProfile);

router.get("/", checkPermission("users", "read"), userController.getUsers);
router.get("/:id", checkPermission("users", "read"), userController.getUser);
router.post(
  "/",
  checkPermission("users", "create"),
  createUserValidation,
  userController.createUser
);
router.put(
  "/:id",
  checkPermission("users", "update"),
  updateUserValidation,
  userController.updateUser
);
router.delete(
  "/:id",
  checkPermission("users", "delete"),
  userController.deleteUser
);

router.put("/:id/password", passwordValidation, userController.updatePassword);

router.put(
  "/:id/profile",
  checkPermission("users", "update"),
  userController.updateUserProfile
);

export default router;
