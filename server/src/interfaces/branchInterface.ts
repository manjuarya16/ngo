export interface BranchInterface {
  id: number;
  branches_id: string;
  name: string;
  city: string | null;
  state: string | null;
  pincode: string | null;
  phone: string | null;
  created_by: number | null;
  updated_by: number | null;
  deleted_by: number | null;
  status: boolean;
  created_at: string;
  updated_at: string;
  is_main: boolean;
}
