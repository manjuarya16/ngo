import { Router, Request, Response } from "express";
import passportAuth from "@src/passport/passport";
import { checkAuth } from "@src/common/middleware/authMiddleware";
import projectManagementService from "@src/services/projectManagementService";
import reportGenerationService from "@src/services/reportGenerationService";
import {
  validateProjectMilestones,
  validateProjectTasks,
  validateProjectDocuments,
  validateStockIssueRequest,
} from "@src/middleware/projectExecutionValidation";
import {
  validateProjectDetails,
  validateProjectTeam,
  validateProjectBudget,
  validateProjectMilestonesTab,
  validateProjectBeneficiaries,
  validateProjectDocumentsTab,
} from "@src/middleware/projectValidation";

const projectManagementRouter = Router();
const { jwtAuth } = passportAuth;

projectManagementRouter.get(
  "/",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    projectManagementService.getProjects(req, res);
  },
);

projectManagementRouter.get(
  "/dropdowns/all",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    projectManagementService.getDropdowns(req, res);
  },
);

projectManagementRouter.get(
  "/funds",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    projectManagementService.getProjectFunds(req, res);
  },
);

projectManagementRouter.get(
  "/project-inventory",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    projectManagementService.getProjectInventory(req, res);
  },
);

projectManagementRouter.get(
  "/expenses/:projectId",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    projectManagementService.getProjectExpenses(req, res);
  },
);

projectManagementRouter.get(
  "/stock-out/:projectId",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    projectManagementService.getProjectStockOut(req, res);
  },
);

projectManagementRouter.post(
  "/expenses/add",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    projectManagementService.addProjectExpense(req, res);
  },
);

projectManagementRouter.get(
  "/reports/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    projectManagementService.getReports(req, res);
  },
);

projectManagementRouter.post(
  "/generate-report",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    reportGenerationService.generateReport(req, res);
  },
);

projectManagementRouter.post(
  "/save-tab",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response, next) => {
    const { tabIndex } = req.body;

    const tabValidators: Record<number, any> = {
      1: validateProjectDetails,
      2: validateProjectTeam,
      3: validateProjectBudget,
      4: validateProjectMilestonesTab,
      5: validateProjectBeneficiaries,
      6: validateProjectDocumentsTab,
    };

    const validator = tabValidators[tabIndex];
    if (validator) {
      return validator(req, res, () =>
        projectManagementService.saveTab(req, res),
      );
    }

    projectManagementService.saveTab(req, res);
  },
);

projectManagementRouter.post(
  "/issue-stock",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    projectManagementService.issueProjectStock(req, res);
  },
);

projectManagementRouter.post(
  "/issue-project-inventory",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    projectManagementService.issueProjectInventory(req, res);
  },
);

projectManagementRouter.get(
  "/asset-out/:projectId",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    projectManagementService.getProjectAssetOut(req, res);
  },
);

projectManagementRouter.get(
  "/paginated",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    projectManagementService.getProjectsPaginated(req, res);
  },
);

projectManagementRouter.post(
  "/issue-asset",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    projectManagementService.issueProjectAsset(req, res);
  },
);

projectManagementRouter.put(
  "/asset-out/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    projectManagementService.updateProjectAssetOut(req, res);
  },
);

projectManagementRouter.delete(
  "/asset-out/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    projectManagementService.deleteProjectAssetOut(req, res);
  },
);

projectManagementRouter.delete(
  "/delete/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    projectManagementService.deleteProject(req, res);
  },
);

projectManagementRouter.get(
  "/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    projectManagementService.getProjectById(req, res);
  },
);

export default projectManagementRouter;
