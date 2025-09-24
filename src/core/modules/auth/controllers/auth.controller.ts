import { db } from "@infra/libs/db";
import { auth } from "@infra/libs/auth";
import { crypto } from "@infra/libs/crypto";
import { TRequest, TResponse, validateRequest } from "@infra/libs/http";
import { ErrorResponse, SuccessResponse } from "@shared/utils/response";

export class AuthController {
  async register(req: TRequest, res: TResponse) {
    try {
      const errors = validateRequest(req);
      if (!errors.isEmpty()) {
        return res.status(400).json(ErrorResponse(errors.array().join("")));
      }

      const { email, username, password, firstName, lastName } = req.body;

      const existingUser = await db.user.findFirst({
        where: {
          OR: [{ email }, { username }],
        },
      });

      if (existingUser) {
        return res.status(409).json(ErrorResponse("User already exists"));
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
              name: "User",
            },
          },
        },
        include: {
          profile: true,
        },
      });

      const token = auth.sign(
        { id: user.id, email: user.email },
        process.env.JWT_SECRET!,
        { expiresIn: "24h" }
      );

      res.status(201).json(
        SuccessResponse("User created successfully", {
          user: {
            id: user.id,
            email: user.email,
            username: user.username,
            firstName: user.firstName,
            lastName: user.lastName,
            profile: user.profile,
          },
          token,
        })
      );
    } catch (error) {
      console.error(error);
      res.status(500).json(ErrorResponse("Internal server error"));
    }
  }

  async login(req: TRequest, res: TResponse) {
    try {
      const errors = validateRequest(req);
      if (!errors.isEmpty()) {
        return res.status(400).json(ErrorResponse(errors.array().join("")));
      }

      const { email, password } = req.body;

      const user = await db.user.findUnique({
        where: { email },
        include: {
          profile: {
            include: {
              permissions: true,
            },
          },
        },
      });

      if (!user || !user.isActive) {
        return res.status(401).json(ErrorResponse("Invalid credentials"));
      }

      const isValidPassword = await crypto.compare(password, user.password);
      if (!isValidPassword) {
        return res.status(401).json(ErrorResponse("Invalid credentials"));
      }

      const token = auth.sign(
        { id: user.id, email: user.email },
        process.env.JWT_SECRET!,
        { expiresIn: "24h" }
      );

      res.json(
        SuccessResponse("Login successful", {
          user: {
            id: user.id,
            email: user.email,
            username: user.username,
            firstName: user.firstName,
            lastName: user.lastName,
            profile: user.profile,
          },
          token,
        })
      );
    } catch (error) {
      console.error(error);
      res.status(500).json(ErrorResponse("Internal server error"));
    }
  }
}
