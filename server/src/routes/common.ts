import { Router, Request, Response } from "express";
import passportAuth from "@src/passport/passport";
import { checkAuth } from "@src/common/middleware/authMiddleware";
import commonService from "@src/services/commonService";
import { upload } from "@src/common/middleware/uploadMiddleware";

const commonRouter = Router();
const { jwtAuth } = passportAuth;

commonRouter.get(
  "/getStates",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    commonService.getStates(req, res);
  },
);

commonRouter.get(
  "/getCities",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    commonService.getCities(req, res);
  },
);

commonRouter.get(
  "/getStateCities",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    commonService.getStateCities(req, res);
  },
);

commonRouter.post("/upload", upload.single("file"), commonService.uploadFile);
commonRouter.post(
  "/upload/base64",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    commonService.uploadBase64File(req, res);
  },
);

commonRouter.post(
  "/upload/base64/store",
  jwtAuth,
  checkAuth,
  (req: Request, res: Response) => {
    commonService.uploadBase64ToDb(req, res);
  },
);

// Temporary debug route: accept base64 store requests without auth for local testing only.
// Remove or secure this in production.
commonRouter.post("/upload/base64/debug", (req: Request, res: Response) => {
  commonService.uploadBase64ToDb(req, res);
});

commonRouter.post("/upload/base64-file/debug", (req: Request, res: Response) => {
  commonService.uploadBase64File(req, res);
});

export default commonRouter;
