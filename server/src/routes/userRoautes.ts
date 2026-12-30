import { Router, Request, Response } from "express";
import userService from "@src/services/userService";
import passportAuth from "@src/passport/passport";
import { checkAuth } from "@src/common/middleware/authMiddleware";
import {
  validateCreateUser,
  validateUpdateUser,
  validateDeleteUser,
  validateIdParam,
} from "@src/middleware/userValidation";

const userRouter = Router();
const { jwtAuth } = passportAuth;

userRouter.get("/", jwtAuth, checkAuth, (req: Request, res: Response) => {
  userService.getUsers(req, res);
});

userRouter.post(
  "/add",
  jwtAuth,
  checkAuth,
  validateCreateUser,
  (req: Request, res: Response) => {
    userService.addUser(req, res);
  },
);

userRouter.put(
  "/update/",
  jwtAuth,
  checkAuth,
  validateUpdateUser,
  (req: Request, res: Response) => {
    userService.updateUser(req, res);
  },
);

userRouter.delete(
  "/delete/:id",
  jwtAuth,
  checkAuth,
  validateIdParam,
  (req: Request, res: Response) => {
    userService.deleteUser(req, res);
  },
);

// Return the next auto-incremented user_id (USR-XXXXX)
userRouter.get("/next-id", jwtAuth, checkAuth, (req: Request, res: Response) => {
  userService.getNextUserId(req, res);
});

/* KEEP THIS LAST */
userRouter.get(
  "/:id",
  jwtAuth,
  checkAuth,
  validateIdParam,
  (req: Request, res: Response) => {
    userService.getUserById(req, res);
  },
);

userRouter.put(
  "/change-password",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    userService.changePassword(req, res);
  },
);

export default userRouter;
