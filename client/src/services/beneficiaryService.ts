import { API } from "@/config";

const getBeneficiaries = () => API.get("/beneficiary/get-list");

const getBeneficiaryById = (id: string) =>
  API.get(`/beneficiary/getBeneficiaryById/${id}`);

export { getBeneficiaries, getBeneficiaryById };
