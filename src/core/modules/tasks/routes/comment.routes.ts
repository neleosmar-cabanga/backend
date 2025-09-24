import { Router, requestInput } from "@infra/libs/http";
import { checkPermission } from "../../auth/middlewares/auth";
import { CommentController } from "../controllers/comment.controller";

const router = Router();
const commentController = new CommentController();

const commentValidation = [
  requestInput("content").isLength({ min: 1, max: 1000 }).trim(),
  requestInput("taskId").isString().notEmpty(),
];

router.get(
  "/task/:taskId",
  checkPermission("comments", "read"),
  commentController.getComments
);
router.post(
  "/",
  checkPermission("comments", "create"),
  commentValidation,
  commentController.createComment
);
router.put(
  "/:id",
  checkPermission("comments", "update"),
  commentValidation,
  commentController.updateComment
);
router.delete(
  "/:id",
  checkPermission("comments", "delete"),
  commentController.deleteComment
);

export default router;
