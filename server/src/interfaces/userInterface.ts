export interface UserInterface {
  id?: number;
  user_id?: string;
  organization_id?: number;
  branch_id?: number;
  department_id?: number;
  role_id?: number;
  user_type_id?: string;
  address_id?: string;
  name: string;
  profile_img?: string;
  email?: string;
  address?: string;
  phone?: string;
  password_hash?: string;
  status?: boolean;
  created_by?: number;
  updated_by?: number;
  deleted_by?: number;
  created_at?: string;
  updated_at?: string;
  last_login?: string;
}
