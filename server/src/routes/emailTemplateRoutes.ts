import express from "express";
import { getEmailTemplates, getEmailTemplateByType, updateEmailTemplate } from "../controllers/emailTemplateController";

const router = express.Router();

router.get("/", getEmailTemplates);
router.get("/:type", getEmailTemplateByType);
router.put("/:type", updateEmailTemplate);

export default router;
