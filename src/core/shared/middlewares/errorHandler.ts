import { ErrorResponse } from "../utils/response";
import { TRequest, TResponse, TNext } from "@infra/libs/http";

export const errorHandler = (
  err: any,
  req: TRequest,
  res: TResponse,
  next: TNext
) => {
  console.error(err);

  if (err.name === "ValidationError") {
    return res.status(400).json(ErrorResponse("Validation Error"));
  }

  if (err.code === "P2002") {
    return res.status(409).json(ErrorResponse("Resource already exists"));
  }

  if (err.code === "P2025") {
    return res.status(404).json(ErrorResponse("Resource not found"));
  }

  res.status(500).json(ErrorResponse("Internal Server Error"));
};
