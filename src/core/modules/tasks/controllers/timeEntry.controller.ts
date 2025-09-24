import { db } from "@infra/libs/db";
import { TRequest, TResponse, validateRequest } from "@infra/libs/http";
import { ErrorResponse, SuccessResponse } from "@shared/utils/response";

export class TimeEntryController {
  async getTimeEntries(req: TRequest, res: TResponse) {
    try {
      const { taskId, userId, startDate, endDate } = req.query;
      const { page = 1, limit = 10 } = req.query;

      const where: any = {};

      if (taskId) where.taskId = taskId;
      if (userId) where.userId = userId;
      if (startDate || endDate) {
        where.date = {};
        if (startDate) where.date.gte = new Date(startDate as string);
        if (endDate) where.date.lte = new Date(endDate as string);
      }

      const timeEntries = await db.timeEntry.findMany({
        where,
        include: {
          task: {
            select: { id: true, title: true },
          },
          user: {
            select: {
              id: true,
              username: true,
              firstName: true,
              lastName: true,
            },
          },
        },
        skip: (Number(page) - 1) * Number(limit),
        take: Number(limit),
        orderBy: { date: "desc" },
      });

      const totalEntries = await db.timeEntry.count({ where });
      const totalHours = await db.timeEntry.aggregate({
        where,
        _sum: { hours: true },
      });

      res.json(
        SuccessResponse("", {
          timeEntries,
          totalHours: totalHours._sum.hours || 0,
          pagination: {
            page: Number(page),
            limit: Number(limit),
            total: totalEntries,
            pages: Math.ceil(totalEntries / Number(limit)),
          },
        })
      );
    } catch (error) {
      console.error(error);
      res.status(500).json(ErrorResponse("Internal server error"));
    }
  }

  async createTimeEntry(req: TRequest, res: TResponse) {
    try {
      const errors = validateRequest(req);
      if (!errors.isEmpty()) {
        return res.status(400).json(ErrorResponse(errors.array().join("")));
      }

      const { description, hours, date, taskId } = req.body;

      const timeEntry = await db.timeEntry.create({
        data: {
          description,
          hours,
          date: new Date(date),
          taskId,
          userId: (req as any).user!.id,
        },
        include: {
          task: {
            select: { id: true, title: true },
          },
          user: {
            select: {
              id: true,
              username: true,
              firstName: true,
              lastName: true,
            },
          },
        },
      });

      res
        .status(201)
        .json(SuccessResponse("Time entry created successfully", timeEntry));
    } catch (error) {
      console.error(error);
      res.status(500).json(ErrorResponse("Internal server error"));
    }
  }

  async updateTimeEntry(req: TRequest, res: TResponse) {
    try {
      const errors = validateRequest(req);
      if (!errors.isEmpty()) {
        return res.status(400).json(ErrorResponse(errors.array().join("")));
      }

      const { id } = req.params;
      const updateData = { ...req.body };

      const existingEntry = await db.timeEntry.findUnique({
        where: { id },
      });

      if (!existingEntry) {
        return res.status(404).json(ErrorResponse("Time entry not found"));
      }

      if (existingEntry.userId !== (req as any).user!.id) {
        return res
          .status(403)
          .json(ErrorResponse("Not authorized to update this time entry"));
      }

      if (updateData.date) {
        updateData.date = new Date(updateData.date);
      }

      const timeEntry = await db.timeEntry.update({
        where: { id },
        data: updateData,
        include: {
          task: {
            select: { id: true, title: true },
          },
          user: {
            select: {
              id: true,
              username: true,
              firstName: true,
              lastName: true,
            },
          },
        },
      });

      res.json(SuccessResponse("Time entry updated successfully", timeEntry));
    } catch (error) {
      console.error(error);
      res.status(500).json(ErrorResponse("Internal server error"));
    }
  }

  async deleteTimeEntry(req: TRequest, res: TResponse) {
    try {
      const { id } = req.params;

      const existingEntry = await db.timeEntry.findUnique({
        where: { id },
      });

      if (!existingEntry) {
        return res.status(404).json(ErrorResponse("Time entry not found"));
      }

      if (existingEntry.userId !== (req as any).user!.id) {
        return res
          .status(403)
          .json(ErrorResponse("Not authorized to delete this time entry"));
      }

      await db.timeEntry.delete({
        where: { id },
      });

      res.json(SuccessResponse("Time entry deleted successfully"));
    } catch (error) {
      console.error(error);
      res.status(500).json(ErrorResponse("Internal server error"));
    }
  }

  async getTimeReport(req: TRequest, res: TResponse) {
    try {
      const { startDate, endDate, userId, taskId } = req.query;

      const where: any = {};

      if (userId) where.userId = userId;
      if (taskId) where.taskId = taskId;
      if (startDate || endDate) {
        where.date = {};
        if (startDate) where.date.gte = new Date(startDate as string);
        if (endDate) where.date.lte = new Date(endDate as string);
      }

      const report = await db.timeEntry.groupBy({
        by: ["taskId", "userId"],
        where,
        _sum: {
          hours: true,
        },
        _count: {
          id: true,
        },
      });

      const detailedReport = await Promise.all(
        report.map(async (item: any) => {
          const task = await db.task.findUnique({
            where: { id: item.taskId },
            select: { id: true, title: true },
          });

          const user = await db.user.findUnique({
            where: { id: item.userId },
            select: {
              id: true,
              username: true,
              firstName: true,
              lastName: true,
            },
          });

          return {
            task,
            user,
            totalHours: item._sum.hours,
            entryCount: item._count.id,
          };
        })
      );

      res.json(
        SuccessResponse("", {
          report: detailedReport,
          summary: {
            totalHours: report.reduce(
              (sum: any, item: any) => sum + (item._sum.hours || 0),
              0
            ),
            totalEntries: report.reduce(
              (sum: any, item: any) => sum + item._count.id,
              0
            ),
          },
        })
      );
    } catch (error) {
      console.error(error);
      res.status(500).json(ErrorResponse("Internal server error"));
    }
  }
}
