import { API } from "@/config";
import type {
  BeneficiaryMasterPayload,
  BeneficiaryCategoryTypePayload,
} from "@/interface/beneficiaryMasterInterface";

const getBeneficiaryMasters = () => API.get("/beneficiarymaster");

const getBeneficiaryMasterById = (id: number | string) =>
  API.get(`/beneficiarymaster/${id}`);

const createBeneficiaryMaster = (data: BeneficiaryMasterPayload) =>
  API.post("/beneficiarymaster/add", data);

const createBeneficiaryCategoryType = (data: BeneficiaryCategoryTypePayload) =>
  API.post("/beneficiarymaster/add-category-type", data);

const updateBeneficiaryMaster = (data: BeneficiaryMasterPayload) =>
  API.put("/beneficiarymaster/update", data);

const deleteBeneficiaryMaster = (id: number | string) =>
  API.delete(`/beneficiarymaster/delete/${id}`);

const getBeneficiaryCategories = () => API.get("/beneficiarymaster/categories");

const getBeneficiaryValues = (parentId: number | string) =>
  API.get(`/beneficiarymaster/values/${parentId}`);

// Category endpoints
const createBeneficiaryCategory = (data: {
  category_name: string;
  category_description?: string;
  status?: string;
}) => API.post("/beneficiarymaster/category/add", data);

const updateBeneficiaryCategory = (data: {
  id: number | string;
  category_name: string;
  category_description?: string;
  status?: string;
}) => API.put("/beneficiarymaster/category/update", data);

export {
  getBeneficiaryMasters,
  getBeneficiaryMasterById,
  createBeneficiaryMaster,
  createBeneficiaryCategoryType,
  createBeneficiaryCategory,
  updateBeneficiaryCategory,
  updateBeneficiaryMaster,
  deleteBeneficiaryMaster,
  getBeneficiaryCategories,
  getBeneficiaryValues,
};

export type { BeneficiaryMasterPayload, BeneficiaryCategoryTypePayload };
