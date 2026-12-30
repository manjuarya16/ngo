import { Router, Request, Response } from "express";
import beneficiaryService from "@src/services/beneficiarySevice";
import passportAuth from "@src/passport/passport";
import { checkAuth } from "@src/common/middleware/authMiddleware";
import { validate } from "@src/middleware/userValidation";
import {
  createProgramEnrollmentSchema,
  updateProgramEnrollmentSchema,
} from "@src/schemas/beneficiarySchema";

const beneficiaryRouter = Router();
const { jwtAuth } = passportAuth;

/* Search Beneficiaries */
beneficiaryRouter.get(
  "/search",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    beneficiaryService.getBeneficiariesPaginated(req, res);
  },
);

/* Get All Beneficiaries */
beneficiaryRouter.get(
  "/get-list",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    beneficiaryService.getBeneficiaries(req, res);
  },
);

/* Get Beneficiaries Paginated */
beneficiaryRouter.get(
  "/get-list-paginated",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    beneficiaryService.getBeneficiariesPaginated(req, res);
  },
);

/* Age Band Stats for Dashboard */
beneficiaryRouter.get(
  "/age-band-stats",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    beneficiaryService.getAgeBandStats(req, res);
  },
);

/* Add Beneficiary */
beneficiaryRouter.post(
  "/add",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    beneficiaryService.addBeneficiary(req, res);
  },
);

/* Update Beneficiary */
beneficiaryRouter.put(
  "/update",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    beneficiaryService.updateBeneficiary(req, res);
  },
);

/* Delete Beneficiary */
beneficiaryRouter.delete(
  "/delete/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    beneficiaryService.deleteBeneficiary(req, res);
  },
);

/* Family Details */
beneficiaryRouter.post(
  "/family-details",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    beneficiaryService.createFamilyDetails(req, res);
  },
);

beneficiaryRouter.get(
  "/family-details/:beneficiaryId",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    beneficiaryService.getFamilyDetailsByBeneficiaryId(req, res);
  },
);

beneficiaryRouter.get(
  "/family-details/detail/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    beneficiaryService.getFamilyDetailById(req, res);
  },
);

beneficiaryRouter.put(
  "/family-details/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    beneficiaryService.updateFamilyDetails(req, res);
  },
);

beneficiaryRouter.delete(
  "/family-details/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    beneficiaryService.deleteFamilyDetails(req, res);
  },
);

/* Education Details */
beneficiaryRouter.post(
  "/education-details",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    beneficiaryService.createEducationDetails(req, res);
  },
);

beneficiaryRouter.get(
  "/education-details/:beneficiaryId",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    beneficiaryService.getEducationDetailsByBeneficiaryId(req, res);
  },
);

beneficiaryRouter.get(
  "/education-details/detail/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    beneficiaryService.getEducationDetailById(req, res);
  },
);

beneficiaryRouter.put(
  "/education-details/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    beneficiaryService.updateEducationDetails(req, res);
  },
);

beneficiaryRouter.delete(
  "/education-details/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    beneficiaryService.deleteEducationDetails(req, res);
  },
);

/* Document Details */
beneficiaryRouter.post(
  "/documents",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    beneficiaryService.createDocumentDetails(req, res);
  },
);

beneficiaryRouter.get(
  "/documents/:beneficiaryId",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    beneficiaryService.getDocumentDetailsByBeneficiaryId(req, res);
  },
);

beneficiaryRouter.get(
  "/documents/detail/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    beneficiaryService.getDocumentDetailById(req, res);
  },
);

beneficiaryRouter.put(
  "/documents/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    beneficiaryService.updateDocumentDetails(req, res);
  },
);

beneficiaryRouter.delete(
  "/documents/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    beneficiaryService.deleteDocumentDetails(req, res);
  },
);

/* Bank Details */
beneficiaryRouter.post(
  "/bank-details",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    beneficiaryService.createBankDetails(req, res);
  },
);

beneficiaryRouter.get(
  "/bank-details/:beneficiaryId",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    beneficiaryService.getBankDetailsByBeneficiaryId(req, res);
  },
);

beneficiaryRouter.get(
  "/bank-details/detail/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    beneficiaryService.getBankDetailById(req, res);
  },
);

beneficiaryRouter.put(
  "/bank-details/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    beneficiaryService.updateBankDetails(req, res);
  },
);

beneficiaryRouter.delete(
  "/bank-details/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    beneficiaryService.deleteBankDetails(req, res);
  },
);

/* Program Outcomes */
beneficiaryRouter.get(
  "/outcomes/success-rate",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    beneficiaryService.getOutcomeSuccessRate(req, res);
  },
);

/* Program Enrollments (per-beneficiary & total) */
beneficiaryRouter.get(
  "/enrollments/total",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    beneficiaryService.getTotalProgramEnrollments(req, res);
  },
);

beneficiaryRouter.get(
  "/enrollments/:beneficiaryId",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    beneficiaryService.getProgramEnrollmentsByBeneficiaryId(req, res);
  },
);

beneficiaryRouter.post(
  "/enrollments",
  jwtAuth,
  checkAuth,
  validate(createProgramEnrollmentSchema),
  (req: Request, res: Response) => {
    beneficiaryService.createProgramEnrollment(req, res);
  },
);

beneficiaryRouter.put(
  "/enrollments/:id",
  jwtAuth,
  checkAuth,
  validate(updateProgramEnrollmentSchema),
  (req: Request, res: Response) => {
    beneficiaryService.updateProgramEnrollment(req, res);
  },
);

beneficiaryRouter.delete(
  "/enrollments/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    beneficiaryService.deleteProgramEnrollment(req, res);
  },
);

/* Beneficiary Master Dropdown Values */
beneficiaryRouter.get(
  "/dropdown/:parentId",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    beneficiaryService.getDropdownValues(req, res);
  },
);

/* KEEP LAST */
beneficiaryRouter.get(
  "/getBeneficiaryById/:id",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    beneficiaryService.getBeneficiaryById(req, res);
  },
);

export default beneficiaryRouter;
