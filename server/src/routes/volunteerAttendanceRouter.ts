import { Router, Request, Response } from "express";
import volunteerAttendanceServices from "@src/services/volunteerAttendanceServices";
import passportAuth from "@src/passport/passport";
import { checkAuth } from "@src/common/middleware/authMiddleware";
import { checkPermission } from "@src/common/middleware/rbacMiddleware";
import {
  validateAttendanceSave,
  validateLeaveSave,
  validateLeaveStatus,
  validateCompOdSave,
  validateCompOdStatus,
  validateShiftSave,
  validateShiftAssign,
  validateHolidaySave,
  validateSettingsSave,
  validateOvertimeSave,
  validateOvertimeApproval,
  validateSalarySettings,
  validateSalaryCalculate,
  validateSalaryProcess,
  validateSalaryAssignment,
} from "@src/middleware/attendanceValidation";

const volunteerAttendanceRouter = Router();
const { jwtAuth } = passportAuth;

volunteerAttendanceRouter.get(
  "/",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    volunteerAttendanceServices.getMonthlyAttendance(req, res);
  },
);

volunteerAttendanceRouter.get(
  "/admin",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    volunteerAttendanceServices.getMonthlyAdminAttendance(req, res);
  },
);

volunteerAttendanceRouter.post(
  "/save",
  jwtAuth,
  checkAuth,
  validateAttendanceSave,
  (req: Request, res: Response) => {
    volunteerAttendanceServices.saveAttendance(req, res);
  },
);

volunteerAttendanceRouter.delete(
  "/delete/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    volunteerAttendanceServices.deleteAttendance(req, res);
  },
);

volunteerAttendanceRouter.delete(
  "/admin/delete/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    volunteerAttendanceServices.deleteAdminAttendance(req, res);
  },
);

volunteerAttendanceRouter.get(
  "/dashboard-metrics",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    volunteerAttendanceServices.getDashboardMetrics(req, res);
  },
);

volunteerAttendanceRouter.post(
  "/bulk-present",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    volunteerAttendanceServices.bulkMarkPresent(req, res);
  },
);

volunteerAttendanceRouter.get(
  "/settings",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    volunteerAttendanceServices.getSettings(req, res);
  },
);

volunteerAttendanceRouter.post(
  "/settings",
  jwtAuth,
  checkAuth,
  validateSettingsSave,
  (req: Request, res: Response) => {
    volunteerAttendanceServices.saveSettings(req, res);
  },
);

volunteerAttendanceRouter.get(
  "/leaves",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    volunteerAttendanceServices.getLeaves(req, res);
  },
);

volunteerAttendanceRouter.post(
  "/leaves",
  jwtAuth,
  checkAuth,
  validateLeaveSave,
  (req: Request, res: Response) => {
    volunteerAttendanceServices.saveLeave(req, res);
  },
);

volunteerAttendanceRouter.post(
  "/leaves/status",
  jwtAuth,
  checkAuth,
  validateLeaveStatus,
  (req: Request, res: Response) => {
    volunteerAttendanceServices.updateLeaveStatus(req, res);
  },
);

volunteerAttendanceRouter.get(
  "/comp-od",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    volunteerAttendanceServices.getCompOd(req, res);
  },
);

volunteerAttendanceRouter.post(
  "/comp-od",
  jwtAuth,
  checkAuth,
  validateCompOdSave,
  (req: Request, res: Response) => {
    volunteerAttendanceServices.saveCompOd(req, res);
  },
);

volunteerAttendanceRouter.post(
  "/comp-od/status",
  jwtAuth,
  checkAuth,
  validateCompOdStatus,
  (req: Request, res: Response) => {
    volunteerAttendanceServices.updateCompOdStatus(req, res);
  },
);

volunteerAttendanceRouter.get(
  "/shifts",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    volunteerAttendanceServices.getShifts(req, res);
  },
);

volunteerAttendanceRouter.post(
  "/shifts",
  jwtAuth,
  checkAuth,
  validateShiftSave,
  (req: Request, res: Response) => {
    volunteerAttendanceServices.saveShift(req, res);
  },
);

volunteerAttendanceRouter.delete(
  "/shifts/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    volunteerAttendanceServices.deleteShift(req, res);
  },
);

volunteerAttendanceRouter.get(
  "/shift-assignments",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    volunteerAttendanceServices.getShiftAssignments(req, res);
  },
);

volunteerAttendanceRouter.post(
  "/shift-assignments",
  jwtAuth,
  checkAuth,
  validateShiftAssign,
  (req: Request, res: Response) => {
    volunteerAttendanceServices.saveShiftAssignment(req, res);
  },
);

volunteerAttendanceRouter.delete(
  "/shift-assignments/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    volunteerAttendanceServices.deleteShiftAssignment(req, res);
  },
);

volunteerAttendanceRouter.get(
  "/holidays",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    volunteerAttendanceServices.getHolidays(req, res);
  },
);

volunteerAttendanceRouter.post(
  "/holidays",
  jwtAuth,
  checkAuth,
  validateHolidaySave,
  (req: Request, res: Response) => {
    volunteerAttendanceServices.saveHoliday(req, res);
  },
);

volunteerAttendanceRouter.delete(
  "/holidays/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    volunteerAttendanceServices.deleteHoliday(req, res);
  },
);

volunteerAttendanceRouter.get(
  "/reports",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    volunteerAttendanceServices.getReports(req, res);
  },
);

// ─── Overtime ────────────────────────────────────────────────

volunteerAttendanceRouter.get(
  "/overtime/my",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    volunteerAttendanceServices.getMyOvertime(req, res);
  },
);

volunteerAttendanceRouter.get(
  "/overtime/pending",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    volunteerAttendanceServices.getPendingOvertime(req, res);
  },
);

volunteerAttendanceRouter.post(
  "/overtime",
  jwtAuth,
  checkAuth,
  validateOvertimeSave,
  (req: Request, res: Response) => {
    volunteerAttendanceServices.saveOvertime(req, res);
  },
);

volunteerAttendanceRouter.post(
  "/overtime/approve",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    volunteerAttendanceServices.approveOvertime(req, res);
  },
);

volunteerAttendanceRouter.post(
  "/overtime/reject",
  jwtAuth,
  checkAuth,
  validateOvertimeApproval,
  (req: Request, res: Response) => {
    volunteerAttendanceServices.rejectOvertime(req, res);
  },
);

// ─── Salary Management ────────────────────────────────────────

volunteerAttendanceRouter.get(
  "/salary/settings",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    volunteerAttendanceServices.getSalarySettings(req, res);
  },
);

volunteerAttendanceRouter.post(
  "/salary/settings",
  jwtAuth,
  checkAuth,
  validateSalarySettings,
  (req: Request, res: Response) => {
    volunteerAttendanceServices.saveSalarySettings(req, res);
  },
);

volunteerAttendanceRouter.get(
  "/salary/payroll",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    volunteerAttendanceServices.getMonthlyPayroll(req, res);
  },
);

volunteerAttendanceRouter.post(
  "/salary/calculate",
  jwtAuth,
  checkAuth,
  validateSalaryCalculate,
  (req: Request, res: Response) => {
    volunteerAttendanceServices.calculateMonthlySalary(req, res);
  },
);

volunteerAttendanceRouter.get(
  "/salary/ngo-fund-balance",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    volunteerAttendanceServices.getNgoFundBalance(req, res);
  },
);

volunteerAttendanceRouter.post(
  "/salary/process",
  jwtAuth,
  checkAuth,
  validateSalaryProcess,
  (req: Request, res: Response) => {
    volunteerAttendanceServices.processSalaries(req, res);
  },
);

volunteerAttendanceRouter.get(
  "/salary/history",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    volunteerAttendanceServices.getSalaryHistory(req, res);
  },
);

volunteerAttendanceRouter.get(
  "/salary/assignable-users",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    volunteerAttendanceServices.getSalaryAssignableUsers(req, res);
  },
);

volunteerAttendanceRouter.get(
  "/salary/assignments/all",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    volunteerAttendanceServices.getAllUserSalaryAssignments(req, res);
  },
);

volunteerAttendanceRouter.post(
  "/salary/assignments",
  jwtAuth,
  checkAuth,
  validateSalaryAssignment,
  (req: Request, res: Response) => {
    volunteerAttendanceServices.upsertUserSalaryAssignment(req, res);
  },
);

volunteerAttendanceRouter.delete(
  "/salary/assignments/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    volunteerAttendanceServices.deleteUserSalaryAssignment(req, res);
  },
);

volunteerAttendanceRouter.get(
  "/salary/user-components",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    volunteerAttendanceServices.getUserSalaryComponents(req, res);
  },
);

volunteerAttendanceRouter.get(
  "/salary/user-components/all",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    volunteerAttendanceServices.getAllUserSalaryComponents(req, res);
  },
);

volunteerAttendanceRouter.post(
  "/salary/user-components",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    volunteerAttendanceServices.upsertUserSalaryComponents(req, res);
  },
);

volunteerAttendanceRouter.delete(
  "/salary/user-components/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    volunteerAttendanceServices.deleteUserSalaryComponents(req, res);
  },
);


/**
 * Get Volunteer Attendance By Id
 * KEEP THIS LAST
 */
volunteerAttendanceRouter.get(
  "/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    volunteerAttendanceServices.getAttendanceById(req, res);
  },
);

volunteerAttendanceRouter.get(
  "/admin/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    volunteerAttendanceServices.getAdminAttendanceById(req, res);
  },
);

export default volunteerAttendanceRouter;
