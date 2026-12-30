import { Router } from 'express';
import adminAuthService from '@src/services/adminAuthService';

const adminAuthRouter = Router();

adminAuthRouter.post('/login', (req, res) => {
  adminAuthService.login(req, res);
});

export default adminAuthRouter;
