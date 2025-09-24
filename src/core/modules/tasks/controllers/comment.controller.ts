import { db } from "@infra/libs/db";
import { TRequest, TResponse, validateRequest } from "@infra/libs/http";
import { ErrorResponse, SuccessResponse } from "@shared/utils/response";

export class CommentController {
  async getComments(req: TRequest, res: TResponse) {
    try {
      const { taskId } = req.params;
      const { page = 1, limit = 10 } = req.query;

      const comments = await db.comment.findMany({
        where: { taskId },
        include: {
          author: {
            select: {
              id: true,
              username: true,
              firstName: true,
              lastName: true,
              avatar: true,
            },
          },
        },
        skip: (Number(page) - 1) * Number(limit),
        take: Number(limit),
        orderBy: { createdAt: "desc" },
      });

      const totalComments = await db.comment.count({
        where: { taskId },
      });

      res.json(
        SuccessResponse("", {
          comments,
          pagination: {
            page: Number(page),
            limit: Number(limit),
            total: totalComments,
            pages: Math.ceil(totalComments / Number(limit)),
          },
        })
      );
    } catch (error) {
      console.error(error);
      res.status(500).json(ErrorResponse("Internal server error"));
    }
  }

  async createComment(req: TRequest, res: TResponse) {
    try {
      const errors = validateRequest(req);
      if (!errors.isEmpty()) {
        return res.status(400).json(ErrorResponse(errors.array().join("")));
      }

      const { content, taskId } = req.body;

      const comment = await db.comment.create({
        data: {
          content,
          taskId,
          authorId: (req as any).user!.id,
        },
        include: {
          author: {
            select: {
              id: true,
              username: true,
              firstName: true,
              lastName: true,
              avatar: true,
            },
          },
        },
      });

      res
        .status(201)
        .json(SuccessResponse("Comment created successfully", comment));
    } catch (error) {
      console.error(error);
      res.status(500).json(ErrorResponse("Internal server error"));
    }
  }

  async updateComment(req: TRequest, res: TResponse) {
    try {
      const errors = validateRequest(req);
      if (!errors.isEmpty()) {
        return res.status(400).json(ErrorResponse(errors.array().join("")));
      }

      const { id } = req.params;
      const { content } = req.body;

      const existingComment = await db.comment.findUnique({
        where: { id },
      });

      if (!existingComment) {
        return res.status(404).json(ErrorResponse("Comment not found"));
      }

      if (existingComment.authorId !== (req as any).user!.id) {
        return res
          .status(403)
          .json(ErrorResponse("Not authorized to update this comment"));
      }

      const comment = await db.comment.update({
        where: { id },
        data: { content },
        include: {
          author: {
            select: {
              id: true,
              username: true,
              firstName: true,
              lastName: true,
              avatar: true,
            },
          },
        },
      });

      res.json(SuccessResponse("Comment updated successfully", comment));
    } catch (error) {
      console.error(error);
      res.status(500).json(ErrorResponse("Internal server error"));
    }
  }

  async deleteComment(req: TRequest, res: TResponse) {
    try {
      const { id } = req.params;

      const existingComment = await db.comment.findUnique({
        where: { id },
      });

      if (!existingComment) {
        return res.status(404).json(ErrorResponse("Comment not found"));
      }

      if (existingComment.authorId !== (req as any).user!.id) {
        return res
          .status(403)
          .json(ErrorResponse("Not authorized to delete this comment"));
      }

      await db.comment.delete({
        where: { id },
      });

      res.json(SuccessResponse("Comment deleted successfully"));
    } catch (error) {
      console.error(error);
      res.status(500).json(ErrorResponse("Internal server error"));
    }
  }
}
