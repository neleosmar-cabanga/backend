import { db } from "@infra/libs/db";
import { crypto } from "@infra/libs/crypto";
import { TRequest, TResponse, validateRequest } from "@infra/libs/http";
import { ErrorResponse, SuccessResponse } from "@shared/utils/response";

export class UserController {
  async getUsers(req: TRequest, res: TResponse) {
    try {
      const { page = 1, limit = 10, search, isActive } = req.query;

      const where: any = {};

      if (search) {
        where.OR = [
          { username: { contains: search as string } },
          { email: { contains: search as string } },
          { firstName: { contains: search as string } },
          { lastName: { contains: search as string } },
        ];
      }

      if (isActive !== undefined) {
        where.isActive = isActive === "true";
      }

      const users = await db.user.findMany({
        where,
        select: {
          id: true,
          email: true,
          username: true,
          firstName: true,
          lastName: true,
          avatar: true,
          isActive: true,
          createdAt: true,
          profile: {
            select: {
              id: true,
              name: true,
              permissions: {
                select: {
                  resource: true,
                  action: true,
                },
              },
            },
          },
          teamMembers: {
            include: {
              team: {
                select: { id: true, name: true } as any,
              },
            },
          },
        },
        skip: (Number(page) - 1) * Number(limit),
        take: Number(limit),
        orderBy: { createdAt: "desc" },
      });

      const totalUsers = await db.user.count({ where });

      res.json({
        users,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total: totalUsers,
          pages: Math.ceil(totalUsers / Number(limit)),
        },
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Internal server error" });
    }
  }

  async getUser(req: TRequest, res: TResponse) {
    try {
      const { id } = req.params;

      const user = await db.user.findUnique({
        where: { id },
        select: {
          id: true,
          email: true,
          username: true,
          firstName: true,
          lastName: true,
          avatar: true,
          isActive: true,
          createdAt: true,
          updatedAt: true,
          profile: {
            include: {
              permissions: true,
            },
          },
          teamMembers: {
            include: {
              team: {
                select: { id: true, name: true, color: true } as any,
              },
            },
          },
          createdTasks: {
            select: {
              id: true,
              title: true,
              status: { select: { name: true } },
            },
            take: 5,
            orderBy: { createdAt: "desc" },
          },
          assignedTasks: {
            select: {
              id: true,
              title: true,
              status: { select: { name: true } },
            },
            take: 5,
            orderBy: { createdAt: "desc" },
          },
        },
      });

      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      res.json(user);
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Internal server error" });
    }
  }

  async createUser(req: TRequest, res: TResponse) {
    try {
      const errors = validateRequest(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { email, username, password, firstName, lastName, profileName } =
        req.body;

      const existingUser = await db.user.findFirst({
        where: {
          OR: [{ email }, { username }],
        },
      });

      if (existingUser) {
        return res.status(409).json({ message: "User already exists" });
      }

      const hashedPassword = await crypto.hash(password, 12);

      const user = await db.user.create({
        data: {
          email,
          username,
          password: hashedPassword,
          firstName,
          lastName,
          profile: {
            create: {
              name: profileName || "User",
            },
          },
        },
        select: {
          id: true,
          email: true,
          username: true,
          firstName: true,
          lastName: true,
          avatar: true,
          isActive: true,
          createdAt: true,
          profile: {
            include: {
              permissions: true,
            },
          },
        },
      });

      res.status(201).json({
        message: "User created successfully",
        user,
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Internal server error" });
    }
  }

  async updateUser(req: TRequest, res: TResponse) {
    try {
      const errors = validateRequest(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { id } = req.params;
      const { email, username, firstName, lastName, isActive, avatar } =
        req.body;

      if (email || username) {
        const existingUser = await db.user.findFirst({
          where: {
            AND: [
              { NOT: { id } },
              {
                OR: [
                  ...(email ? [{ email }] : []),
                  ...(username ? [{ username }] : []),
                ],
              },
            ],
          },
        });

        if (existingUser) {
          return res
            .status(409)
            .json({ message: "Email or username already exists" });
        }
      }

      const user = await db.user.update({
        where: { id },
        data: {
          ...(email && { email }),
          ...(username && { username }),
          ...(firstName && { firstName }),
          ...(lastName && { lastName }),
          ...(isActive !== undefined && { isActive }),
          ...(avatar !== undefined && { avatar }),
        },
        select: {
          id: true,
          email: true,
          username: true,
          firstName: true,
          lastName: true,
          avatar: true,
          isActive: true,
          updatedAt: true,
          profile: {
            include: {
              permissions: true,
            },
          },
        },
      });

      res.json({
        message: "User updated successfully",
        user,
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Internal server error" });
    }
  }

  async updatePassword(req: TRequest, res: TResponse) {
    try {
      const errors = validateRequest(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { id } = req.params;
      const { currentPassword, newPassword } = req.body;

      if ((req as any).user!.id !== id) {
        return res
          .status(403)
          .json({ message: "Not authorized to change this user password" });
      }

      const user = await db.user.findUnique({
        where: { id },
      });

      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const isValidPassword = await crypto.compare(
        currentPassword,
        user.password
      );
      if (!isValidPassword) {
        return res
          .status(400)
          .json({ message: "Current password is incorrect" });
      }

      const hashedPassword = await crypto.hash(newPassword, 12);

      await db.user.update({
        where: { id },
        data: { password: hashedPassword },
      });

      res.json({ message: "Password updated successfully" });
    } catch (error) {
      console.error("Update password error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  }

  async deleteUser(req: TRequest, res: TResponse) {
    try {
      const { id } = req.params;

      const user = await db.user.findUnique({
        where: { id },
      });

      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const tasksCount = await db.task.count({
        where: {
          OR: [{ creatorId: id }, { assigneeId: id }],
        },
      });

      if (tasksCount > 0) {
        await db.user.update({
          where: { id },
          data: { isActive: false },
        });

        return res.json({
          message: "User deactivated successfully (has associated tasks)",
        });
      }

      await db.user.delete({
        where: { id },
      });

      res.json({ message: "User deleted successfully" });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Internal server error" });
    }
  }

  async updateUserProfile(req: TRequest, res: TResponse) {
    try {
      const { id } = req.params;
      const { profileName, permissions } = req.body;

      const user = await db.user.findUnique({
        where: { id },
        include: { profile: true },
      });

      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      if (profileName) {
        await db.profile.update({
          where: { id: user.profile!.id },
          data: { name: profileName },
        });
      }

      if (permissions && Array.isArray(permissions)) {
        await db.permission.deleteMany({
          where: { profileId: user.profile!.id },
        });

        if (permissions.length > 0) {
          await db.permission.createMany({
            data: permissions.map((perm: any) => ({
              profileId: user.profile!.id,
              resource: perm.resource,
              action: perm.action,
            })),
          });
        }
      }

      const updatedUser = await db.user.findUnique({
        where: { id },
        select: {
          id: true,
          email: true,
          username: true,
          firstName: true,
          lastName: true,
          profile: {
            include: {
              permissions: true,
            },
          },
        },
      });

      res.json({
        message: "User profile updated successfully",
        user: updatedUser,
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Internal server error" });
    }
  }

  async getProfile(req: TRequest, res: TResponse) {
    try {
      const user = await db.user.findUnique({
        where: { id: (req as any).user!.id },
        select: {
          id: true,
          email: true,
          username: true,
          firstName: true,
          lastName: true,
          avatar: true,
          createdAt: true,
          profile: {
            include: {
              permissions: true,
            },
          },
          teamMembers: {
            include: {
              team: {
                select: { id: true, name: true, color: true } as any,
              },
            },
          },
        },
      });

      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      res.json(user);
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Internal server error" });
    }
  }
}
