import { Router, type Request, type Response } from "express";
import mongoose from "mongoose";
import User from "../models/User";
import type {
  ApiResponse,
  DeleteAccountBody,
  LoginBody,
  SignupBody,
  UpdateAccountBody,
} from "../../shared/types";

const router = Router();

router.post(
  "/signup",
  async (req: Request<{}, ApiResponse, Partial<SignupBody>>, res: Response<ApiResponse>) => {
    try {
      const { name, email, dept, password } = req.body;

      if (!name || !email || !dept || !password) {
        res.status(400).json({ message: "Please fill in all fields." });
        return;
      }
      if (password.length < 6) {
        res.status(400).json({ message: "Password must be at least 6 characters." });
        return;
      }

      const existingUser = await User.findOne({ email: email.toLowerCase() });
      if (existingUser) {
        res.status(400).json({ message: "This email is already registered. Please login." });
        return;
      }

      const hashedPassword = await Bun.password.hash(password);
      const user = await User.create({ name, email, dept, password: hashedPassword });

      res.status(201).json({
        message: "Signup successful! You can now login.",
        user: { id: user._id.toString(), name: user.name, email: user.email, dept: user.dept },
      });
    } catch (error) {
      console.error("Signup error:", error);
      res.status(500).json({ message: "Something went wrong. Please try again." });
    }
  }
);

router.post(
  "/login",
  async (req: Request<{}, ApiResponse, Partial<LoginBody>>, res: Response<ApiResponse>) => {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        res.status(400).json({ message: "Please enter email and password." });
        return;
      }

      const user = await User.findOne({ email: email.toLowerCase() });
      if (!user || !(await Bun.password.verify(password, user.password))) {
        res.status(401).json({ message: "Invalid email or password." });
        return;
      }

      res.json({
        message: `Welcome back, ${user.name}!`,
        user: { id: user._id.toString(), name: user.name, email: user.email, dept: user.dept },
      });
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ message: "Something went wrong. Please try again." });
    }
  }
);

router.patch(
  "/account",
  async (
    req: Request<{}, ApiResponse, Partial<UpdateAccountBody>>,
    res: Response<ApiResponse>
  ) => {
    try {
      const { id, name, email, dept, password } = req.body;

      if (
        typeof id !== "string" ||
        typeof name !== "string" ||
        typeof email !== "string" ||
        typeof dept !== "string" ||
        typeof password !== "string" ||
        !name.trim() ||
        !email.trim() ||
        !dept.trim() ||
        !password
      ) {
        res.status(400).json({ message: "Please fill in all fields." });
        return;
      }
      if (!mongoose.isValidObjectId(id)) {
        res.status(401).json({ message: "Invalid account or password." });
        return;
      }

      const normalizedEmail = email.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        res.status(400).json({ message: "Please enter a valid email address." });
        return;
      }

      const user = await User.findById(id);
      if (!user || !(await Bun.password.verify(password, user.password))) {
        res.status(401).json({ message: "Invalid account or password." });
        return;
      }

      const existingUser = await User.findOne({
        email: normalizedEmail,
        _id: { $ne: user._id },
      });
      if (existingUser) {
        res.status(409).json({ message: "This email is already registered." });
        return;
      }

      user.name = name.trim();
      user.email = normalizedEmail;
      user.dept = dept.trim();
      await user.save();

      res.json({
        message: "Your account details have been updated.",
        user: { id: user._id.toString(), name: user.name, email: user.email, dept: user.dept },
      });
    } catch (error) {
      if (error instanceof Error && "code" in error && error.code === 11000) {
        res.status(409).json({ message: "This email is already registered." });
        return;
      }
      console.error("Account update error:", error);
      res.status(500).json({ message: "Something went wrong. Please try again." });
    }
  }
);

router.delete(
  "/account",
  async (
    req: Request<{}, ApiResponse, Partial<DeleteAccountBody>>,
    res: Response<ApiResponse>
  ) => {
    try {
      const { id, password } = req.body;
      if (!id || !password) {
        res.status(400).json({ message: "Please enter your password to delete your account." });
        return;
      }
      if (!mongoose.isValidObjectId(id)) {
        res.status(401).json({ message: "Invalid account or password." });
        return;
      }

      const user = await User.findById(id);
      if (!user || !(await Bun.password.verify(password, user.password))) {
        res.status(401).json({ message: "Invalid account or password." });
        return;
      }

      const result = await User.deleteOne({ _id: user._id });
      if (result.deletedCount !== 1) {
        res.status(404).json({ message: "Account was not found." });
        return;
      }

      res.json({ message: "Your account and its server data have been deleted." });
    } catch (error) {
      console.error("Account deletion error:", error);
      res.status(500).json({ message: "Something went wrong. Please try again." });
    }
  }
);

export default router;
