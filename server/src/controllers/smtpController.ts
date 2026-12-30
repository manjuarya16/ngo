import type { Request, Response } from "express";
import smtpService from "@src/services/smtpService";

const getSettings = async (req: Request, res: Response) => {
  await smtpService.getSettings(req, res);
};

const updateSettings = async (req: Request, res: Response) => {
  await smtpService.updateSettings(req, res);
};

export default {
  getSettings,
  updateSettings,
};
