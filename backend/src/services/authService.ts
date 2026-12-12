import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import type { DbInstance } from "../db/database.js";
import { AppError } from "../errors/AppError.js";
import { signToken } from "../middleware/auth.js";

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: "user" | "admin";
  created_at: string;
}

export class AuthService {
  constructor(private db: DbInstance) {}

  register(name: string, email: string, password: string) {
    const cleanEmail = email.trim().toLowerCase();
    const existing = this.db
      .prepare("SELECT id FROM users WHERE email = ?")
      .get(cleanEmail) as { id: string } | undefined;

    if (existing) {
      throw new AppError("An account with this email already exists", 409);
    }

    const passwordHash = bcrypt.hashSync(password, 10);
    const id = crypto.randomUUID();
    const now = new Date().toISOString();

    const createUser = this.db.transaction(() => {
      const countRow = this.db.prepare("SELECT COUNT(*) as count FROM users").get() as {
        count: number;
      };
      const role: "admin" | "user" = countRow.count === 0 ? "admin" : "user";
      this.db
        .prepare(
          "INSERT INTO users (id, name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?, ?)",
        )
        .run(id, name.trim(), cleanEmail, passwordHash, role, now);
      return role;
    });

    const role = createUser();
    const user = { id, name: name.trim(), email: cleanEmail, role };
    const token = signToken({ sub: id, email: cleanEmail, name: user.name, role });
    return { token, user };
  }

  login(email: string, password: string) {
    const cleanEmail = email.trim().toLowerCase();
    const row = this.db
      .prepare("SELECT id, name, email, password_hash, role FROM users WHERE email = ?")
      .get(cleanEmail) as UserRecord | undefined;

    if (!row || !bcrypt.compareSync(password, row.password_hash)) {
      throw new AppError("Invalid email or password", 401);
    }

    const user = { id: row.id, name: row.name, email: row.email, role: row.role };
    const token = signToken({ sub: row.id, email: row.email, name: row.name, role: row.role });
    return { token, user };
  }
}

