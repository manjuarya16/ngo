export interface ProjectMasterDetails {
  id: number;
  project_master_id: string;
  master_type: "type" | "category" | "tag" | "budget_category";
  name: string;
  description?: string;
  color?: string;
  is_active: boolean;
  created_by?: string;
  created_at: string;
  updated_at: string;
}

export interface ProjectMasterPayload {
  id?: number | string;
  master_type: "type" | "category" | "tag" | "budget_category";
  name: string;
  description?: string;
  color?: string;
  status: "A" | "I";
}
