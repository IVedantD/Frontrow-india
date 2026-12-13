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
    const user = { id, name: doc.name, email: doc.email, phone: doc.phone ?? "", role };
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
    const user = { id, name: row.name, email: row.email, phone: row.phone ?? "", role: row.role };
    const token = signToken({ sub: id, email: row.email, name: row.name, role: row.role });
    return { token, user };
  }

  async getProfile(userId: string) {
    const row = (await UserModel.findById(userId).lean()) as UserDoc | null;
    if (!row) throw new AppError("User not found", 404);
    return {
      id: row._id.toString(),
      name: row.name,
      email: row.email,
      phone: row.phone ?? "",
      role: row.role,
    };
  }

  async updateProfile(userId: string, name: string, phone: string) {
    const updated = (await UserModel.findByIdAndUpdate(
      userId,
      { $set: { name: name.trim(), phone: phone.trim() } },
      { returnDocument: "after" },
    ).lean()) as UserDoc | null;
    if (!updated) throw new AppError("User not found", 404);

    const id = updated._id.toString();
    const user = {
      id,
      name: updated.name,
      email: updated.email,
      phone: updated.phone ?? "",
      role: updated.role,
    };
    const token = signToken({ sub: id, email: updated.email, name: updated.name, role: updated.role });
    return { token, user };
  }

  async changePassword(userId: string, currentPassword: string, newPassword: string) {
    const row = (await UserModel.findById(userId).lean()) as UserDoc | null;
    if (!row) throw new AppError("User not found", 404);
    if (!bcrypt.compareSync(currentPassword, row.password_hash)) {
      throw new AppError("Current password is incorrect", 400);
    }
    const passwordHash = bcrypt.hashSync(newPassword, 10);
    await UserModel.findByIdAndUpdate(userId, { $set: { password_hash: passwordHash } });
    return { ok: true };
  }
}
