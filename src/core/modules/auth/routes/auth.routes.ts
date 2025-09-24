import { Router, requestInput } from "@infra/libs/http";
import { AuthController } from "../controllers/auth.controller";

const router = Router();
const authController = new AuthController();

const registerValidation = [
  requestInput("email").isEmail().normalizeEmail(),
  requestInput("username").isLength({ min: 3, max: 20 }).trim(),
  requestInput("password").isLength({ min: 6 }),
  requestInput("firstName").isLength({ min: 2, max: 50 }).trim(),
  requestInput("lastName").isLength({ min: 2, max: 50 }).trim(),
];

const loginValidation = [
  requestInput("email").isEmail().normalizeEmail(),
  requestInput("password").notEmpty(),
];

router.post("/register", registerValidation, authController.register);
router.post("/login", loginValidation, authController.login);

export default router;
