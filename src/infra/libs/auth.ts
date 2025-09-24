import { verify as _verify, sign as _sign } from "jsonwebtoken";

function verify(token: string, secret: string) {
  return _verify(token, secret);
}

function sign(payload: any, secret: string, options: { expiresIn: string }) {
  return _sign(payload, secret, options as any);
}

export const auth = { verify, sign };
