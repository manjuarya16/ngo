export interface BeneficiaryMaster {
  id: number;
  beneficiary_type_id?: number;
  parent_id: number | null;
  parent_name?: string;
  type_name: string;
  name?: string;
  label?: string;
  code?: string;
  short_code?: string;
  sort_order?: number;
  order_no?: number;
  description: string;
  status: string;
  created_at?: string;
}

export interface BeneficiaryMasterPayload {
  id?: number | string;
  parent_id: number | string | null;
  type_name: string;
  code?: string;
  sort_order?: number | string;
  description: string;
  status: string;
}

export interface BeneficiaryCategoryTypePayload {
  mode: "existing" | "new";
  category_id?: number | string | null;
  category_name?: string;
  category_description?: string;
  type_name?: string;
  type_names?: string[];
  code?: string;
  sort_order?: number | string;
  description?: string;
  status?: string;
}

export interface BeneficiaryTypeDetails {
  id: number;
  beneficiary_type_id: number;
  parent_id: number | null;
  type_name: string;
  description: string;
  status: string;
  created_at: string;
}

export interface AddCategoryTypeBody {
  mode?: "existing" | "new";
  category_id?: number | string | null;
  category_name?: string;
  category_description?: string;
  type_name?: string;
  type_names?: string[];
  code?: string;
  sort_order?: number | string;
  description?: string;
  status?: string;
}
