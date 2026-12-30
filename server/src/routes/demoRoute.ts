import { Router, Request, Response } from "express";
import demoService from "@src/services/demoService";
import passportAuth from "@src/passport/passport";
import { checkSuperAdmin } from "@src/common/middleware/checkSuperAdmin";

const demoRouter = Router();
const { jwtAuth } = passportAuth;

// Public: Submit Book Demo Request
demoRouter.post("/book-demo", (req: Request, res: Response) => {
  demoService.submitDemoRequest(req, res);
});

// Public: Direct Self-Service Trial Organization Creation
demoRouter.post("/start-trial", (req: Request, res: Response) => {
  demoService.startDirectTrial(req, res);
});
demoRouter.post("/public/start-trial", (req: Request, res: Response) => {
  demoService.startDirectTrial(req, res);
});

// Public: Email OTP Verification for Trial Registration
demoRouter.post("/send-otp", (req: Request, res: Response) => {
  demoService.sendVerificationOtp(req, res);
});
demoRouter.post("/public/send-otp", (req: Request, res: Response) => {
  demoService.sendVerificationOtp(req, res);
});
demoRouter.post("/verify-otp", (req: Request, res: Response) => {
  demoService.verifyEmailOtp(req, res);
});
demoRouter.post("/public/verify-otp", (req: Request, res: Response) => {
  demoService.verifyEmailOtp(req, res);
});

// Super Admin: List all demo requests
demoRouter.get("/admin/demos", jwtAuth, checkSuperAdmin, (req: Request, res: Response) => {
  demoService.getDemoRequests(req, res);
});

// Super Admin: Update demo status
demoRouter.patch("/admin/demos/:id/status", jwtAuth, checkSuperAdmin, (req: Request, res: Response) => {
  demoService.updateDemoStatus(req, res);
});

// Super Admin: Activate Free Trial
demoRouter.post("/admin/demos/:id/activate-trial", jwtAuth, checkSuperAdmin, (req: Request, res: Response) => {
  demoService.activateTrial(req, res);
});

// Super Admin: Suspend / Resume Linked Trial Organization
demoRouter.patch("/admin/demos/:id/trial-status", jwtAuth, checkSuperAdmin, (req: Request, res: Response) => {
  demoService.toggleTrialStatus(req, res);
});

export default demoRouter;
