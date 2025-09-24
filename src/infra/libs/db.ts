import { PrismaClient } from "@prisma/client";

let _db: PrismaClient;

function getPrismaClient(): PrismaClient {
  if (!_db) {
    _db = new PrismaClient();
  }

  return _db;
}

const db = getPrismaClient();

export { db };
