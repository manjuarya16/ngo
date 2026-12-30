import { Router, Request, Response } from "express";
import webhookService from "@src/services/webhookService";

const webhookRouter = Router();

// Public webhook endpoint for payment gateway callbacks
webhookRouter.post("/razorpay", (req: Request, res: Response) => {
  webhookService.handleRazorpayWebhook(req, res);
});

export default webhookRouter;
