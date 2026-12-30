import express from "express";
import { getEmailTemplates, getEmailTemplateByType, updateEmailTemplate } from "../controllers/emailTemplateController";
import passportAuth from "@src/passport/passport";
import { checkAuth } from "@src/common/middleware/authMiddleware";

const router = express.Router();
const { jwtAuth } = passportAuth;

router.get("/", jwtAuth, checkAuth, getEmailTemplates);
router.get("/:type", jwtAuth, checkAuth, getEmailTemplateByType);
router.put("/:type", jwtAuth, checkAuth, updateEmailTemplate);

export default router;
