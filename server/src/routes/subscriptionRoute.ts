import { Router, Request, Response } from "express";
import subscriptionService from "@src/services/subscriptionService";
import passportAuth from "@src/passport/passport";

const subscriptionRouter = Router();
const { jwtAuth } = passportAuth;

// Public: Get all active plans
subscriptionRouter.get("/plans", (req: Request, res: Response) => {
  subscriptionService.getPlans(req, res);
});

// Public: Get organization's subscription details by slug / subdomain without login
subscriptionRouter.get("/public-info", (req: Request, res: Response) => {
  subscriptionService.getPublicSubscriptionInfo(req, res);
});

// Public: Create order without login
subscriptionRouter.post("/public-create-order", (req: Request, res: Response) => {
  subscriptionService.publicCreateOrder(req, res);
});

// Public: Verify payment without login
subscriptionRouter.post("/public-verify-payment", (req: Request, res: Response) => {
  subscriptionService.publicVerifyPayment(req, res);
});

// Protected: Get current organization's subscription & payments (for logged in tenant users)
subscriptionRouter.get("/current", jwtAuth, (req: Request, res: Response) => {
  subscriptionService.getCurrentSubscription(req, res);
});

// Protected: Create Razorpay Order
subscriptionRouter.post("/create-order", jwtAuth, (req: Request, res: Response) => {
  subscriptionService.createOrder(req, res);
});

// Protected: Verify Payment & Activate
subscriptionRouter.post("/verify-payment", jwtAuth, (req: Request, res: Response) => {
  subscriptionService.verifyPayment(req, res);
});

export default subscriptionRouter;
