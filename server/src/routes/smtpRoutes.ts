import { Router } from "express";
import smtpController from "@src/controllers/smtpController";
import passportAuth from "@src/passport/passport";
import { checkAuth } from "@src/common/middleware/authMiddleware";

const smtpRouter = Router();
const { jwtAuth } = passportAuth;

smtpRouter.get("/", jwtAuth, checkAuth, smtpController.getSettings);
smtpRouter.put("/", jwtAuth, checkAuth, smtpController.updateSettings);

export default smtpRouter;
