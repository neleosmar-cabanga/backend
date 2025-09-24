import { body, validationResult } from "express-validator";
import {
  Router,
  json,
  urlencoded,
  Request,
  Response,
  NextFunction,
} from "express";
import express from "express";

const requestInput = body;
const getApp = () => express();
const validateRequest = (req: Request) => validationResult(req);

type TRequest = Request;
type TNext = NextFunction;
type TResponse = Response;

export {
  TRequest,
  TResponse,
  TNext,
  Router,
  requestInput,
  validateRequest,
  json,
  urlencoded,
  getApp,
};
