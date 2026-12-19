import bcrypt from "bcryptjs";

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(
  password: string,
  passwordHash: string
) {
  if (Buffer.byteLength(password, "utf8") > 72) {
    return false;
  }

  return bcrypt.compare(password, passwordHash);
}
