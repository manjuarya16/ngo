import { Request, Response } from "express";
import { EmailTemplateService } from "../services/emailTemplateService";
import { getActiveOrganizationId } from "../common/util/tenantHelper";

export const getEmailTemplates = async (req: Request, res: Response) => {
  try {
    const orgId = getActiveOrganizationId(req);
    const templates = await EmailTemplateService.getAllTemplates(orgId);
    res.status(200).json(templates);
  } catch (error) {
    console.error("Error fetching email templates:", error);
    res.status(500).json({ error: "Failed to fetch email templates" });
  }
};

export const getEmailTemplateByType = async (req: Request, res: Response) => {
  try {
    const { type } = req.params;
    const orgId = getActiveOrganizationId(req);
    const template = await EmailTemplateService.getTemplateByType(type as string, orgId);
    
    if (!template) {
      return res.status(404).json({ error: "Template not found" });
    }
    
    res.status(200).json(template);
  } catch (error) {
    console.error(`Error fetching email template ${req.params.type}:`, error);
    res.status(500).json({ error: "Failed to fetch email template" });
  }
};

export const updateEmailTemplate = async (req: Request, res: Response) => {
  try {
    const { type } = req.params;
    const { subject, body_html } = req.body;
    const orgId = getActiveOrganizationId(req);

    if (!subject || !body_html) {
      return res.status(400).json({ error: "Subject and body_html are required" });
    }

    const template = await EmailTemplateService.updateTemplate(type as string, subject, body_html, orgId);
    
    if (!template) {
      return res.status(404).json({ error: "Template not found" });
    }

    res.status(200).json(template);
  } catch (error) {
    console.error(`Error updating email template ${req.params.type}:`, error);
    res.status(500).json({ error: "Failed to update email template" });
  }
};
