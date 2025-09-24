import { db } from "@infra/libs/db";
import { TRequest, TResponse, validateRequest } from "@infra/libs/http";
import { ErrorResponse, SuccessResponse } from "@shared/utils/response";

export class TaskController {
  async getTasks(req: TRequest, res: TResponse) {
    try {
      const {
        page = 1,
        limit = 10,
        status,
        priority,
        assignee,
        team,
      } = req.query;

      const where: any = {};

      if (status) where.statusId = status;
      if (priority) where.priorityId = priority;
      if (assignee) where.assigneeId = assignee;
      if (team) where.teamId = team;

      const tasks = await db.task.findMany({
        where,
        include: {
          creator: {
            select: {
              id: true,
              username: true,
              firstName: true,
              lastName: true,
            },
          },
          assignee: {
            select: {
              id: true,
              username: true,
              firstName: true,
              lastName: true,
            },
          },
          status: true,
          priority: true,
          team: true,
          subtasks: {
            include: {
              status: true,
              priority: true,
              assignee: {
                select: {
                  id: true,
                  username: true,
                  firstName: true,
                  lastName: true,
                },
              },
            },
          },
          comments: {
            include: {
              author: {
                select: {
                  id: true,
                  username: true,
                  firstName: true,
                  lastName: true,
                },
              },
            },
            orderBy: { createdAt: "desc" },
            take: 3,
          },
          observers: {
            include: {
              user: {
                select: {
                  id: true,
                  username: true,
                  firstName: true,
                  lastName: true,
                },
              },
            },
          },
          timeEntries: {
            select: {
              hours: true,
            },
          },
        },
        skip: (Number(page) - 1) * Number(limit),
        take: Number(limit),
        orderBy: { createdAt: "desc" },
      });

      const totalTasks = await db.task.count({ where });

      const tasksWithTotalHours = tasks.map((task: any) => ({
        ...task,
        totalHours: task.timeEntries.reduce(
          (sum: any, entry: any) => sum + entry.hours,
          0
        ),
      }));

      res.json(
        SuccessResponse("", {
          tasks: tasksWithTotalHours,
          pagination: {
            page: Number(page),
            limit: Number(limit),
            total: totalTasks,
            pages: Math.ceil(totalTasks / Number(limit)),
          },
        })
      );
    } catch (error) {
      console.error(error);
      res.status(500).json(ErrorResponse("Internal server error"));
    }
  }

  async getTask(req: TRequest, res: TResponse) {
    try {
      const { id } = req.params;

      const task = await db.task.findUnique({
        where: { id },
        include: {
          creator: {
            select: {
              id: true,
              username: true,
              firstName: true,
              lastName: true,
            },
          },
          assignee: {
            select: {
              id: true,
              username: true,
              firstName: true,
              lastName: true,
            },
          },
          status: true,
          priority: true,
          team: true,
          parent: {
            select: { id: true, title: true },
          },
          subtasks: {
            include: {
              status: true,
              priority: true,
              assignee: {
                select: {
                  id: true,
                  username: true,
                  firstName: true,
                  lastName: true,
                },
              },
            },
          },
          comments: {
            include: {
              author: {
                select: {
                  id: true,
                  username: true,
                  firstName: true,
                  lastName: true,
                },
              },
            },
            orderBy: { createdAt: "desc" },
          },
          observers: {
            include: {
              user: {
                select: {
                  id: true,
                  username: true,
                  firstName: true,
                  lastName: true,
                },
              },
            },
          },
          timeEntries: {
            include: {
              user: {
                select: {
                  id: true,
                  username: true,
                  firstName: true,
                  lastName: true,
                },
              },
            },
            orderBy: { date: "desc" },
          },
        },
      });

      if (!task) {
        return res.status(404).json(ErrorResponse("Task not found"));
      }

      const totalHours = task.timeEntries.reduce(
        (sum: any, entry: any) => sum + entry.hours,
        0
      );

      res.json(
        SuccessResponse("", {
          ...task,
          totalHours,
        })
      );
    } catch (error) {
      console.error(error);
      res.status(500).json(ErrorResponse("Internal server error"));
    }
  }

  async createTask(req: TRequest, res: TResponse) {
    try {
      const errors = validateRequest(req);
      if (!errors.isEmpty()) {
        return res.status(400).json(ErrorResponse(errors.array().join("")));
      }

      const {
        title,
        description,
        startDate,
        dueDate,
        estimatedHours,
        assigneeId,
        statusId,
        priorityId,
        teamId,
        parentId,
      } = req.body;

      const task = await db.task.create({
        data: {
          title,
          description,
          startDate: startDate ? new Date(startDate) : null,
          dueDate: dueDate ? new Date(dueDate) : null,
          estimatedHours,
          creatorId: (req as any).user!.id,
          assigneeId,
          statusId,
          priorityId,
          teamId,
          parentId,
        },
        include: {
          creator: {
            select: {
              id: true,
              username: true,
              firstName: true,
              lastName: true,
            },
          },
          assignee: {
            select: {
              id: true,
              username: true,
              firstName: true,
              lastName: true,
            },
          },
          status: true,
          priority: true,
          team: true,
          parent: { select: { id: true, title: true } },
        },
      });

      res.status(201).json(SuccessResponse("Task created successfully", task));
    } catch (error) {
      console.error(error);
      res.status(500).json(ErrorResponse("Internal server error"));
    }
  }

  async updateTask(req: TRequest, res: TResponse) {
    try {
      const errors = validateRequest(req);
      if (!errors.isEmpty()) {
        return res.status(400).json(ErrorResponse(errors.array().join("")));
      }

      const { id } = req.params;
      const updateData = { ...req.body };

      if (updateData.startDate) {
        updateData.startDate = new Date(updateData.startDate);
      }
      if (updateData.dueDate) {
        updateData.dueDate = new Date(updateData.dueDate);
      }
      if (updateData.completedAt) {
        updateData.completedAt = new Date(updateData.completedAt);
      }

      const task = await db.task.update({
        where: { id },
        data: updateData,
        include: {
          creator: {
            select: {
              id: true,
              username: true,
              firstName: true,
              lastName: true,
            },
          },
          assignee: {
            select: {
              id: true,
              username: true,
              firstName: true,
              lastName: true,
            },
          },
          status: true,
          priority: true,
          team: true,
          parent: { select: { id: true, title: true } },
        },
      });

      res.json(SuccessResponse("Task updated successfully", task));
    } catch (error) {
      console.error(error);
      res.status(500).json(ErrorResponse("Internal server error"));
    }
  }

  async deleteTask(req: TRequest, res: TResponse) {
    try {
      const { id } = req.params;

      await db.task.delete({
        where: { id },
      });

      res.json(SuccessResponse("Task deleted successfully"));
    } catch (error) {
      console.error(error);
      res.status(500).json(ErrorResponse("Internal server error"));
    }
  }

  async addObserver(req: TRequest, res: TResponse) {
    try {
      const { taskId, userId } = req.body;

      const observer = await db.observer.create({
        data: {
          taskId,
          userId,
        },
        include: {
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
        .json(SuccessResponse("Observer added successfully", observer));
    } catch (error) {
      console.error(error);
      res.status(500).json(ErrorResponse("Internal server error"));
    }
  }

  async removeObserver(req: TRequest, res: TResponse) {
    try {
      const { id } = req.params;

      await db.observer.delete({
        where: { id },
      });

      res.json(SuccessResponse("Observer removed successfully"));
    } catch (error) {
      console.error(error);
      res.status(500).json(ErrorResponse("Internal server error"));
    }
  }
}
