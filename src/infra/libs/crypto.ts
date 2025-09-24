import { compare as _compare, hash as _hash } from "bcryptjs";

const hash = async (str: string, salt: number) => await _hash(str, salt);
const compare = async (plaintext: string, hashedtext: string) => {
  return await _compare(plaintext, hashedtext);
};

export const crypto = { hash, compare };
