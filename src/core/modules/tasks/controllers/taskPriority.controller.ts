import { db } from "@infra/libs/db";
import { TRequest, TResponse, validateRequest } from "@infra/libs/http";
import { ErrorResponse, SuccessResponse } from "@shared/utils/response";

export class TaskPriorityController {
  async getPriorities(req: TRequest, res: TResponse) {
    try {
      const priorities = await db.taskPriority.findMany({
        orderBy: { level: "desc" },
      });

      res.json(SuccessResponse("", priorities));
    } catch (error) {
      console.error(error);
      res.status(500).json(ErrorResponse("Internal server error"));
    }
  }

  async createPriority(req: TRequest, res: TResponse) {
    try {
      const errors = validateRequest(req);
      if (!errors.isEmpty()) {
        return res.status(400).json(ErrorResponse(errors.array().join("")));
      }

      const { name, description, color, level, isDefault } = req.body;

      if (isDefault) {
        await db.taskPriority.updateMany({
          where: { isDefault: true },
          data: { isDefault: false },
        });
      }

      const priority = await db.taskPriority.create({
        data: { name, description, color, level, isDefault },
      });

      res
        .status(201)
        .json(SuccessResponse("Priority created successfully", priority));
    } catch (error) {
      console.error(error);
      res.status(500).json(ErrorResponse("Internal server error"));
    }
  }

  async updatePriority(req: TRequest, res: TResponse) {
    try {
      const { id } = req.params;
      const updateData = req.body;

      if (updateData.isDefault) {
        await db.taskPriority.updateMany({
          where: {
            isDefault: true,
            NOT: { id },
          },
          data: { isDefault: false },
        });
      }

      const priority = await db.taskPriority.update({
        where: { id },
        data: updateData,
      });

      res.json(SuccessResponse("Priority updated successfully", priority));
    } catch (error) {
      console.error(error);
      res.status(500).json(ErrorResponse("Internal server error"));
    }
  }

  async deletePriority(req: TRequest, res: TResponse) {
    try {
      const { id } = req.params;

      const tasksCount = await db.task.count({
        where: { priorityId: id },
      });

      if (tasksCount > 0) {
        return res
          .status(400)
          .json(ErrorResponse("Cannot delete priority with associated tasks"));
      }

      await db.taskPriority.delete({
        where: { id },
      });

      res.json(SuccessResponse("Priority deleted successfully"));
    } catch (error) {
      console.error(error);
      res.status(500).json(ErrorResponse("Internal server error"));
    }
  }
}
