import { Router, Request, Response } from "express";
import userService from "@src/services/userService";
import {
  validateLogin,
  validateCreateUser,
  validateForgotPassword,
  validateVerifyEmail,
  validateResetPassword,
} from "@src/middleware/userValidation";

const authRouter = Router();

authRouter.post(
  "/login",
  validateLogin,
  async (req: Request, res: Response) => {
    userService.login(req, res);
  },
);

authRouter.post(
  "/register",
  validateCreateUser,
  async (req: Request, res: Response) => {
    userService.addUser(req, res);
  },
);

authRouter.post("/logout", async (req: Request, res: Response) => {
  userService.logout(req, res);
});

authRouter.post(
  "/forgot-password",
  validateForgotPassword,
  async (req: Request, res: Response) => {
    userService.forgotPassword(req, res);
  },
);

authRouter.post(
  "/verify-email",
  validateVerifyEmail,
  async (req: Request, res: Response) => {
    userService.verifyEmail(req, res);
  },
);

authRouter.post(
  "/reset-password",
  validateResetPassword,
  async (req: Request, res: Response) => {
    userService.resetPassword(req, res);
  },
);

export default authRouter;
