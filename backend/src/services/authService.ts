import bcrypt from "bcryptjs";
import { UserModel, type UserDoc } from "../db/models.js";
import { AppError } from "../errors/AppError.js";
import { signToken } from "../middleware/auth.js";

export class AuthService {
  async register(name: string, email: string, password: string) {
    const cleanEmail = email.trim().toLowerCase();
    const existing = await UserModel.findOne({ email: cleanEmail }).lean();
    if (existing) {
      throw new AppError("An account with this email already exists", 409);
    }

    const totalUsers = await UserModel.countDocuments();
    const role: "admin" | "user" = totalUsers === 0 ? "admin" : "user";
    const passwordHash = bcrypt.hashSync(password, 10);

    const doc = (await UserModel.create({
      name: name.trim(),
      email: cleanEmail,
      password_hash: passwordHash,
      role,
      created_at: new Date().toISOString(),
    })) as UserDoc;

    const id = doc._id.toString();
    const user = { id, name: doc.name, email: doc.email, role };
    const token = signToken({ sub: id, email: doc.email, name: doc.name, role });
    return { token, user };
  }

  async login(email: string, password: string) {
    const cleanEmail = email.trim().toLowerCase();
    const row = (await UserModel.findOne({ email: cleanEmail }).lean()) as UserDoc | null;

    if (!row || !bcrypt.compareSync(password, row.password_hash)) {
      throw new AppError("Invalid email or password", 401);
    }

    const id = row._id.toString();
    const user = { id, name: row.name, email: row.email, role: row.role };
    const token = signToken({ sub: id, email: row.email, name: row.name, role: row.role });
    return { token, user };
  }
}
