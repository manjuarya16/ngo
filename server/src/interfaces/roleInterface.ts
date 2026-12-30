export interface RoleInterface {
  id?: number;
  role_id?: string;
  organization_id?: number;
  branch_id?: number;
  parent_role_id?: number | null;
  name: string;
  description?: string;
  permissions?: string[] | Record<string, any>;
  branch_type?: string;
  status?: boolean;
  created_by?: number;
  updated_by?: number;
  deleted_by?: number;
  created_at?: string;
  updated_at?: string;
}
