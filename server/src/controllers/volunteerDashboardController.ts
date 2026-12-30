import type { Request, Response } from "express";
import { getVolunteerDashboardData } from "@src/services/volunteerDashboardService";

class VolunteerDashboardController {
  public async getDashboardData(req: Request, res: Response): Promise<void> {
    await getVolunteerDashboardData(req, res);
  }
}

export default new VolunteerDashboardController();
