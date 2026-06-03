"use server";

import prisma from "@/lib/db";
import bcrypt from "bcryptjs";
import { ActionResult } from "@/lib/types";

export async function registerUser(data: {
  name: string;
  email: string;
  password: string;
  role: string;
}): Promise<ActionResult> {
  try {
    const { name, email, password, role } = data;

    if (!name || !email || !password || !role) {
      return { success: false, error: "All fields are required." };
    }

    // Check if the user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return { success: false, error: "An account with this email already exists." };
    }

    // Hash the password securely
    const passwordHash = await bcrypt.hash(password, 10);

    // Create the new user
    await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        role: role as any,
      },
    });

    return { success: true };
  } catch (error: any) {
    console.error("Failed to register user:", error);
    return { success: false, error: "An error occurred during registration." };
  }
}
