import 'dotenv/config';
import { connectDB, disconnectDB } from '../config/db.js';
import User from '../models/User.js';

/**
 * One-time CLI script to securely bootstrap the initial superadmin account
 * using environment variables (`SUPERADMIN_NAME`, `SUPERADMIN_EMAIL`, `SUPERADMIN_PASSWORD`).
 */
const seedSuperAdmin = async () => {
  const name = process.env.SUPERADMIN_NAME?.trim();
  const email = process.env.SUPERADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SUPERADMIN_PASSWORD;

  if (!name || !email || !password) {
    console.error(
      '[Seed] Missing SUPERADMIN_NAME, SUPERADMIN_EMAIL, or SUPERADMIN_PASSWORD in .env'
    );
    process.exit(1);
  }

  if (password.length < 10 || !/(?=.*[A-Za-z])(?=.*\d)/.test(password)) {
    console.error(
      '[Seed] SUPERADMIN_PASSWORD must be at least 10 characters and include letters and numbers'
    );
    process.exit(1);
  }

  try {
    await connectDB();

    const existingSuperAdmin = await User.findOne({ role: 'superadmin' });
    if (existingSuperAdmin) {
      console.info(
        `[Seed] A superadmin account already exists (${existingSuperAdmin.email}). Skipping creation.`
      );
      return;
    }

    const emailInUse = await User.findOne({ email });
    if (emailInUse) {
      console.error(
        `[Seed] Email ${email} is already registered with role "${emailInUse.role}". Use a dedicated superadmin email.`
      );
      process.exitCode = 1;
      return;
    }

    const superadmin = await User.create({
      name,
      email,
      password,
      role: 'superadmin',
      isActive: true,
      isVerified: true,
    });

    console.info(`[Seed] Initial superadmin created successfully: ${superadmin.email}`);
    console.info('[Seed] Security reminder: Remove SUPERADMIN_PASSWORD from .env after seeding.');
  } catch (error) {
    console.error(`[Seed] Failed to seed superadmin: ${error.message}`);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
};

seedSuperAdmin();
