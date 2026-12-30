import { Router, Request, Response } from "express";
import volunteerTaskServices from "@src/services/volunteerTaskServices";
import passportAuth from "@src/passport/passport";
import { checkAuth } from "@src/common/middleware/authMiddleware";

const volunteerTaskManagementRouter = Router();
const { jwtAuth } = passportAuth;

/**
 * Get All Volunteer Tasks
 */
volunteerTaskManagementRouter.get(
  "/",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    volunteerTaskServices.getAllVolunteerTasks(req, res);
  },
);

/**
 * Add Volunteer Task
 */
volunteerTaskManagementRouter.post(
  "/add",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    volunteerTaskServices.createVolunteerTask(req, res);
  },
);

/**
 * Update Volunteer Task
 */
volunteerTaskManagementRouter.put(
  "/update",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    volunteerTaskServices.updateVolunteerTask(req, res);
  },
);

/**
 * Delete Volunteer Task
 */
volunteerTaskManagementRouter.delete(
  "/delete/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    volunteerTaskServices.deleteVolunteerTask(req, res);
  },
);

/**
 * Get Volunteer Task By Id
 * KEEP THIS LAST
 */
volunteerTaskManagementRouter.get(
  "/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    volunteerTaskServices.getVolunteerTaskById(req, res);
  },
);

export default volunteerTaskManagementRouter;
