import { db } from "@infra/libs/db";
import { TRequest, TResponse, validateRequest } from "@infra/libs/http";
import { ErrorResponse, SuccessResponse } from "@shared/utils/response";

export class TeamController {
  async getTeams(req: TRequest, res: TResponse) {
    try {
      const { page = 1, limit = 10 } = req.query;

      const teams = await db.team.findMany({
        include: {
          members: {
            include: {
              user: {
                select: {
                  id: true,
                  username: true,
                  firstName: true,
                  lastName: true,
                  avatar: true,
                },
              },
            },
          },
          tasks: {
            select: {
              id: true,
              title: true,
              status: {
                select: { id: true, name: true },
              },
            },
          },
        },
        skip: (Number(page) - 1) * Number(limit),
        take: Number(limit),
        orderBy: { createdAt: "desc" },
      });

      const totalTeams = await db.team.count();

      res.json(
        SuccessResponse("", {
          teams,
          pagination: {
            page: Number(page),
            limit: Number(limit),
            total: totalTeams,
            pages: Math.ceil(totalTeams / Number(limit)),
          },
        })
      );
    } catch (error) {
      console.error(error);
      res.status(500).json(ErrorResponse("Internal server error"));
    }
  }

  async getTeam(req: TRequest, res: TResponse) {
    try {
      const { id } = req.params;

      const team = await db.team.findUnique({
        where: { id },
        include: {
          members: {
            include: {
              user: {
                select: {
                  id: true,
                  username: true,
                  firstName: true,
                  lastName: true,
                  avatar: true,
                },
              },
            },
          },
          tasks: {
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
        },
      });

      if (!team) {
        return res.status(404).json(ErrorResponse("Team not found"));
      }

      res.json(SuccessResponse("", team));
    } catch (error) {
      console.error(error);
      res.status(500).json(ErrorResponse("Internal server error"));
    }
  }

  async createTeam(req: TRequest, res: TResponse) {
    try {
      const errors = validateRequest(req);
      if (!errors.isEmpty()) {
        return res.status(400).json(ErrorResponse(errors.array().join("")));
      }

      const { name, description, color } = req.body;

      const team = await db.team.create({
        data: {
          name,
          description,
          color,
          members: {
            create: {
              userId: (req as any).user!.id,
              role: "ADMIN",
            },
          },
        },
        include: {
          members: {
            include: {
              user: {
                select: {
                  id: true,
                  username: true,
                  firstName: true,
                  lastName: true,
                  avatar: true,
                },
              },
            },
          },
        },
      });

      res.status(201).json(SuccessResponse("Team created successfully", team));
    } catch (error) {
      console.error(error);
      res.status(500).json(ErrorResponse("Internal server error"));
    }
  }

  async updateTeam(req: TRequest, res: TResponse) {
    try {
      const errors = validateRequest(req);
      if (!errors.isEmpty()) {
        return res.status(400).json(ErrorResponse(errors.array().join("")));
      }

      const { id } = req.params;
      const updateData = req.body;

      const team = await db.team.update({
        where: { id },
        data: updateData,
        include: {
          members: {
            include: {
              user: {
                select: {
                  id: true,
                  username: true,
                  firstName: true,
                  lastName: true,
                  avatar: true,
                },
              },
            },
          },
        },
      });

      res.json(SuccessResponse("Team updated successfully", team));
    } catch (error) {
      console.error(error);
      res.status(500).json(ErrorResponse("Internal server error"));
    }
  }

  async deleteTeam(req: TRequest, res: TResponse) {
    try {
      const { id } = req.params;

      await db.team.delete({
        where: { id },
      });

      res.json(SuccessResponse("Team deleted successfully"));
    } catch (error) {
      console.error(error);
      res.status(500).json(ErrorResponse("Internal server error"));
    }
  }

  async addMember(req: TRequest, res: TResponse) {
    try {
      const { teamId, userId, role = "MEMBER" } = req.body;

      const member = await db.teamMember.create({
        data: {
          teamId,
          userId,
          role,
        },
        include: {
          user: {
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
        .json(SuccessResponse("Member added successfully", member));
    } catch (error) {
      console.error(error);
      res.status(500).json(ErrorResponse("Internal server error"));
    }
  }

  async removeMember(req: TRequest, res: TResponse) {
    try {
      const { id } = req.params;

      await db.teamMember.delete({
        where: { id },
      });

      res.json(SuccessResponse("Member removed successfully"));
    } catch (error) {
      console.error(error);
      res.status(500).json(ErrorResponse("Internal server error"));
    }
  }

  async updateMemberRole(req: TRequest, res: TResponse) {
    try {
      const { id } = req.params;
      const { role } = req.body;

      const member = await db.teamMember.update({
        where: { id },
        data: { role },
        include: {
          user: {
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

      res.json(SuccessResponse("Member role updated successfully", member));
    } catch (error) {
      console.error(error);
      res.status(500).json(ErrorResponse("Internal server error"));
    }
  }
}
