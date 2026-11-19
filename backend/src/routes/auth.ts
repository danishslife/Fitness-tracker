import type { Request, Response } from "express";
import express from "express";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import { User } from "../entities/User";
import { z } from "zod";
import { validateBody } from "../middlewares/schemaValidator";
import { requireAuth } from "../middlewares/requireAuth";
import { AppDataSource } from "../data-source";
import { QueryFailedError } from "typeorm";

const registerSchema = z.object({
  firstName: z.string().trim(),
  lastName: z.string().trim(),
  email: z.string().trim().toLowerCase().pipe(z.email("Invalid email address")),
  password: z.string().min(8, "Password must be at least 8 characters."),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Invalid email address")),
  password: z.string().min(1, "Password is required"),
});

const updateProfileSchema = z
  .object({
    firstName: z.string().trim().min(1, "First name can't be empty."),
    lastName: z.string().trim().min(1, "Last name can't be empty."),
    newPassword: z.string().min(8, "Password must be at least 8 characters."),
    oldPassword: z.string().min(1, "Current password is required."),
  })
  .strict()
  .partial()
  .superRefine((data, ctx) => {
    const hasOld = data.oldPassword !== undefined;
    const hasNew = data.newPassword !== undefined;

    if (hasNew && !hasOld) {
      ctx.addIssue({
        code: "custom",
        path: ["oldPassword"],
        message: "Enter your current password to set a new one.",
      });
    }

    if (hasOld && !hasNew) {
      ctx.addIssue({
        code: "custom",
        path: ["newPassword"],
        message: "Enter a new password.",
      });
    }

    if (hasOld && hasNew && data.oldPassword === data.newPassword) {
      ctx.addIssue({
        code: "custom",
        path: ["newPassword"],
        message: "New password must be different from your current one.",
      });
    }

    if (!Object.values(data).some((value) => value !== undefined)) {
      ctx.addIssue({
        code: "custom",
        message: "Provide at least one field to update.",
      });
    }
  });

const toPublicUser = (user: User) => ({
  id: user.id,
  email: user.email,
  firstName: user.firstName,
  lastName: user.lastName,
});

const router = express.Router();

const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) {
  throw new Error("JWT_SECRET environment variable is required");
}

function signToken(userId: string) {
  return jwt.sign({ userId }, jwtSecret as string, {
    expiresIn: "7d",
  });
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    error instanceof QueryFailedError &&
    (error.driverError as { code?: string }).code === "23505"
  );
}

const userRepository = AppDataSource.getRepository(User);

router.post(
  "/register",
  validateBody(registerSchema),
  async (req: Request, res: Response) => {
    const { firstName, lastName, email, password } = req.body;

    try {
      const hashedPassword = await bcrypt.hash(password, 10);
      const user = await userRepository.save(
        userRepository.create({
          firstName,
          lastName,
          email,
          password: hashedPassword,
        }),
      );
      res.status(201).json({
        token: signToken(String(user.id)),
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
        },
      });
    } catch (error: unknown) {
      if (isDuplicateKeyError(error)) {
        res.status(409).json({ message: "Email is already registered" });
        return;
      }
      const message =
        error instanceof Error ? error.message : "An error occured";
      res.status(500).json({ message });
    }
  },
);

router.post(
  "/login",
  validateBody(loginSchema),
  async (req: Request, res: Response) => {
    const { email, password } = req.body;

    try {
      const user = await userRepository.findOneBy({ email });

      if (!user) {
        res.status(401).json({ message: "Invalid email or password" });
        return;
      }

      const isMatch = await bcrypt.compare(password, user.password);

      if (!isMatch) {
        res.status(401).json({ message: "Invalid email or password" });
        return;
      }

      res.json({
        token: signToken(String(user.id)),
        user: {
          id: user.id,
          email: user.email,
          lastName: user.lastName,
          firstName: user.firstName,
        },
      });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "An error occured";
      res.status(500).json({ message });
    }
  },
);

router.get("/me", requireAuth, (_req: Request, res: Response) => {
  const user = res.locals["user"];
  res.json({ user: toPublicUser(user) });
});

router.patch(
  "/me",
  requireAuth,
  validateBody(updateProfileSchema),
  async (req: Request, res: Response) => {
    const { firstName, lastName, newPassword, oldPassword } =
      req.body as z.infer<typeof updateProfileSchema>;
    const authUser = res.locals["user"];
    const user = await userRepository.findOne({
      where: { id: authUser.id },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        password: true,
      },
    });

    if (!user) {
      res.status(401).json({ message: "Invalid profile data." });
      return;
    }

    if (firstName != null) user.firstName = firstName;
    if (lastName != null) user.lastName = lastName;
    if (newPassword != null && oldPassword != null) {
      const isMatch = await bcrypt.compare(oldPassword, user.password);
      if (!isMatch) {
        return res
          .status(400)
          .json({ message: "Current password is incorrect" });
      }

      user.password = await bcrypt.hash(newPassword, 10);
    }

    try {
      const saved = await userRepository.save(user);
      return res.json({ user: toPublicUser(saved) });
    } catch (error) {
      if (error instanceof QueryFailedError) {
        const code = (error.driverError as { code?: string }).code;

        if (code?.startsWith("22") || code?.startsWith("23")) {
          return res.status(400).json({ message: "Invalid profile data." });
        }
      }

      console.error("Failed to update profile:", error);
      return res
        .status(500)
        .json({ message: "Something went wrong updating your profile." });
    }
  },
);

router.delete("/me", requireAuth, async (req: Request, res: Response) => {
  const { password } = req.body;

  const authUser = res.locals["user"];
  const user = await userRepository.findOne({
    where: { id: authUser.id },
    select: { id: true, password: true },
  });

  if (!user) {
    res.status(404).json({ message: "Invalid Request" });
    return;
  }

  if (password == null || password === "") {
    return res.status(400).json({ message: "Current password is required" });
  }
  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    return res.status(400).json({ message: "Current password is incorrect" });
  }

  try {
    await userRepository.remove(user);
    return res.status(200).json({ message: "Account deleted" });
  } catch (error) {
    if (error instanceof QueryFailedError) {
      const code = (error.driverError as { code?: string }).code;
      if (code?.startsWith("22") || code?.startsWith("23")) {
        return res.status(400).json({ message: "Unable to delete account." });
      }
    }
    console.error("Failed to delete account:", error);
    return res.status(500).json({
      message: "Something went wrong deleting your account.",
    });
  }
});

export default router;
