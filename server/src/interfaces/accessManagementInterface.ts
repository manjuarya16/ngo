export interface ModuleAccessInterface {
  id?: number;
  role_id: number;
  module_key: string;
  module_name: string;
  can_view?: boolean;
  can_add?: boolean;
  can_update?: boolean;
  can_delete?: boolean;
  status?: boolean;
  created_by?: number;
  updated_by?: number;
  deleted_by?: number;
}

export interface SaveRoleAccessInterface {
  role_id: number;
  access: ModuleAccessInterface[];
  updated_by?: number;
}
