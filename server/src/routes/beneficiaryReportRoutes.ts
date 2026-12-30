import { Router } from 'express';
import beneficiaryReportService from '../services/beneficiaryReportService';
import passportAuth from "@src/passport/passport";
import { checkAuth } from "@src/common/middleware/authMiddleware";

const router = Router();
const { jwtAuth } = passportAuth;

router.get('/', jwtAuth, checkAuth, beneficiaryReportService.getBeneficiaryReportData);

export default router;
