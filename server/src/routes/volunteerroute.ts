import { Router, Request, Response } from "express";
import volunteerServices from "@src/services/volunteerservices";
import passportAuth from "@src/passport/passport";
import { checkAuth } from "@src/common/middleware/authMiddleware";

const volunteerRouter = Router();
const { jwtAuth } = passportAuth;

/**
 * Get All Volunteers
 * Optional query: ?status=active&branch_id=1&department_id=2
 */
volunteerRouter.get("/", jwtAuth, checkAuth, (req: Request, res: Response) => {
  volunteerServices.getAllVolunteers(req, res);
});

/**
 * Get Next Volunteer Code (for prefill on registration form)
 */
volunteerRouter.get(
  "/next-code",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    volunteerServices.getNextVolunteerCode(req, res);
  },
);

/**
 * Add Volunteer (Registration + Skills & Availability)
 */
volunteerRouter.post(
  "/add",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    volunteerServices.addVolunteer(req, res);
  },
);

/**
 * Update Volunteer
 */
volunteerRouter.put(
  "/update",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    volunteerServices.updateVolunteer(req, res);
  },
);

/**
 * Delete Volunteer (soft delete)
 */
volunteerRouter.delete(
  "/delete/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    volunteerServices.deleteVolunteer(req, res);
  },
);

/**
 * Get Volunteer By Id
 * KEEP THIS LAST
 */
volunteerRouter.get(
  "/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    volunteerServices.getVolunteerById(req, res);
  },
);

export default volunteerRouter;
