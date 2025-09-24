import { db } from "@infra/libs/db";
import { auth } from "@infra/libs/auth";
import { ErrorResponse } from "@shared/utils/response";
import { TResponse, TNext, TRequest } from "@infra/libs/http";

export const authMiddleware = async (
  req: TRequest,
  res: TResponse,
  next: TNext
) => {
  try {
    const authHeader = (req.headers as any).authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json(ErrorResponse("Access token required"));
    }

    const token = authHeader.substring(7);
    const decoded = auth.verify(token, process.env.JWT_SECRET!) as any;

    const user = await db.user.findUnique({
      where: { id: decoded.id },
      include: {
        profile: {
          include: {
            permissions: true,
          },
        },
      },
    });

    if (!user || !user.isActive) {
      return res.status(401).json(ErrorResponse("User not found or inactive"));
    }

    (req as any).user = {
      id: user.id,
      email: user.email,
      profile: user.profile,
    };

    next();
  } catch (error) {
    return res.status(401).json(ErrorResponse("Invalid token"));
  }
};

export const checkPermission = (resource: string, action: string) => {
  return (req: TRequest, res: TResponse, next: TNext) => {
    const userPermissions = (req as any).user?.profile?.permissions || [];

    const hasPermission = userPermissions.some(
      (perm: any) => perm.resource === resource && perm.action === action
    );

    if (!hasPermission) {
      return res.status(403).json(ErrorResponse("Insufficient permissions"));
    }

    next();
  };
};
