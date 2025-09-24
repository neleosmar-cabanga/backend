import { db } from "@infra/libs/db";
import { TRequest, TResponse, validateRequest } from "@infra/libs/http";
import { ErrorResponse, SuccessResponse } from "@shared/utils/response";

export class TaskStatusController {
  async getStatuses(req: TRequest, res: TResponse) {
    try {
      const statuses = await db.taskStatus.findMany({
        orderBy: { order: "asc" },
      });

      res.json(SuccessResponse("", statuses));
    } catch (error) {
      console.error(error);
      res.status(500).json(ErrorResponse("Internal server error"));
    }
  }

  async createStatus(req: TRequest, res: TResponse) {
    try {
      const errors = validateRequest(req);
      if (!errors.isEmpty()) {
        return res.status(400).json(ErrorResponse(errors.array().join("")));
      }

      const { name, description, color, order, isDefault } = req.body;

      if (isDefault) {
        await db.taskStatus.updateMany({
          where: { isDefault: true },
          data: { isDefault: false },
        });
      }

      const status = await db.taskStatus.create({
        data: { name, description, color, order, isDefault },
      });

      res
        .status(201)
        .json(SuccessResponse("Status created successfully", status));
    } catch (error) {
      console.error(error);
      res.status(500).json(ErrorResponse("Internal server error"));
    }
  }

  async updateStatus(req: TRequest, res: TResponse) {
    try {
      const { id } = req.params;
      const updateData = req.body;

      if (updateData.isDefault) {
        await db.taskStatus.updateMany({
          where: {
            isDefault: true,
            NOT: { id },
          },
          data: { isDefault: false },
        });
      }

      const status = await db.taskStatus.update({
        where: { id },
        data: updateData,
      });

      res.json(SuccessResponse("Status updated successfully", status));
    } catch (error) {
      console.error(error);
      res.status(500).json(ErrorResponse("Internal server error"));
    }
  }

  async deleteStatus(req: TRequest, res: TResponse) {
    try {
      const { id } = req.params;

      const tasksCount = await db.task.count({
        where: { statusId: id },
      });

      if (tasksCount > 0) {
        return res
          .status(400)
          .json(ErrorResponse("Cannot delete status with associated tasks"));
      }

      await db.taskStatus.delete({
        where: { id },
      });

      res.json(SuccessResponse("Status deleted successfully"));
    } catch (error) {
      console.error(error);
      res.status(500).json(ErrorResponse("Internal server error"));
    }
  }
}
