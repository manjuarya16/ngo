import { Router } from "express";
import commonRouter from "./common";
import organizationRouter from "./organizationRoute";
import beneficiarymasterRouter from "./beneficiarymasterRoute";
import donationmasterRouter from "./donationmasterRoute";
import donationRouter from "./donationRoute";
// import projectManagementRouter from "./projectManagementRoute";
import beneficiaryRouter from "./beneficiaryRoute";
import beneficiarytrackingRouter from "./beneficiarytrackingRoute";
import branchRouter from "./branchRaoute";
import roleRouter from "./rolesRoutes";
import userRouter from "./userRoautes";
import authRouter from "./authRoute";
import departmentRouter from "./departmentRoutes";
import volunteerTaskRouter from "./volunteerTaskRouter";
import stockRouter from "./stockRoute";
import stockmasterRouter from "./stockmasterRoute";
import volunteerAttendanceRouter from "./volunteerAttendanceRouter";
import projectmasterRouter from "./projectmasterRoute";
import projectManagementRouter from "./projectManagementRoute";
import accessManagementRouter from "./accessManagementRoute";
import dashboardRouter from "./dashboardRoute";
import assetRouter from "./assetRoute";
import volunteerRouter from "./volunteerroute";
import volunteerMasterRouter from "./volunteerMasterRoute";
import volunteerDashboardRouter from "./volunteerDashboardRoute";
import stockDashboardRouter from "./stockDashboardRoute";
import beneficiaryReportRouter from "./beneficiaryReportRoutes";
import financeRouter from "./financeRoute";
import emailTemplateRouter from "./emailTemplateRoutes";
import smtpRouter from "./smtpRoutes";
import adminRouter from "./adminRoute";
import adminAuthRouter from "./adminAuthRoute";
import subscriptionRouter from "./subscriptionRoute";
import demoRouter from "./demoRoute";
import webhookRouter from "./webhookRoute";

const apiRouter = Router();

// Public Webhooks
apiRouter.use("/webhooks", webhookRouter);

// Auth routes (public - no authentication required)
apiRouter.use("/", authRouter);

// Public Demo Booking & Trial
apiRouter.use("/", demoRouter);

// Subscription & Razorpay routes
apiRouter.use("/subscription", subscriptionRouter);

// Super Admin Auth routes (public)
apiRouter.use("/admin", adminAuthRouter);

// Super Admin Protected routes (requires JWT authentication + checkSuperAdmin)
apiRouter.use("/admin", adminRouter);

// Protected routes (requires JWT authentication)
apiRouter.use("/common", commonRouter);
apiRouter.use("/organization", organizationRouter);
apiRouter.use("/beneficiarymaster", beneficiarymasterRouter);
apiRouter.use("/donationmaster", donationmasterRouter);
apiRouter.use("/donation", donationRouter);
// apiRouter.use("/project-management", projectManagementRouter);
apiRouter.use("/beneficiary", beneficiaryRouter);
apiRouter.use("/beneficiarytracking", beneficiarytrackingRouter);
apiRouter.use("/branch", branchRouter);
apiRouter.use("/role", roleRouter);
apiRouter.use("/user", userRouter);
apiRouter.use("/department", departmentRouter);
apiRouter.use("/volunteer-task", volunteerTaskRouter);
apiRouter.use("/stock", stockRouter);
apiRouter.use("/stock-master", stockmasterRouter);
apiRouter.use("/projectmaster", projectmasterRouter);
apiRouter.use("/project-management", projectManagementRouter);
apiRouter.use("/dashboard", dashboardRouter);
apiRouter.use("/auth", authRouter);
apiRouter.use("/volunteer-attendance", volunteerAttendanceRouter);
apiRouter.use("/access-management", accessManagementRouter);
apiRouter.use("/asset", assetRouter);
apiRouter.use("/volunteer", volunteerRouter);
apiRouter.use("/volunteer-master", volunteerMasterRouter);
apiRouter.use("/volunteer-dashboard", volunteerDashboardRouter);
apiRouter.use("/stock-dashboard", stockDashboardRouter);
apiRouter.use("/beneficiary-reports", beneficiaryReportRouter);
apiRouter.use("/finance", financeRouter);
apiRouter.use("/email-templates", emailTemplateRouter);
apiRouter.use("/smtp", smtpRouter);

export default apiRouter;
