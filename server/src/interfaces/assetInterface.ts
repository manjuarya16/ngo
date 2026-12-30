export type AssetAcquisitionType = "Purchase" | "Donation_InKind" | "Self_Entry";

export type AssetCondition = "Good" | "Fair" | "Poor" | "Damaged" | "Under Repair";

export type AssetStatus = "Active" | "Disposed" | "Lost" | "Under Maintenance";

export type AssetMovementType =
  | "Assign"
  | "Transfer"
  | "Return"
  | "Sent_For_Repair"
  | "Received_From_Repair";

export type AssetMaintenanceStatus = "Completed" | "Pending" | "In Progress";

export type AssetDisposalType =
  | "Write_Off"
  | "Sold"
  | "Donated_Out"
  | "Destroyed"
  | "Lost";

export interface AssetCategoryPayload {
  id?: number | null;
  name: string;
  description?: string | null;
  status?: string;
}

export interface AssetPayload {
  id?: number | string | null;
  asset_name: string;
  category_id: number | string;
  acquisition_type: AssetAcquisitionType;
  acquisition_date?: string | null;
  purchase_cost?: number | string | null;
  current_value?: number | string | null;
  vendor_name?: string | null;
  invoice_number?: string | null;
  donation_item_id?: number | string | null;
  branch_id?: number | string | null;
  location_detail?: string | null;
  assigned_to_user_id?: number | string | null;
  assigned_to_name?: string | null;
  asset_condition?: AssetCondition;
  status?: AssetStatus;
  serial_number?: string | null;
  model_number?: string | null;
  warranty_expiry?: string | null;
  notes?: string | null;
  created_by?: number | string | null;
}

export interface AssetMovementPayload {
  asset_id: number | string;
  movement_type: AssetMovementType;
  from_location?: string | null;
  to_location?: string | null;
  from_user_id?: number | string | null;
  to_user_id?: number | string | null;
  from_branch_id?: number | string | null;
  to_branch_id?: number | string | null;
  movement_date: string;
  remarks?: string | null;
  created_by?: number | string | null;
}

export interface AssetMaintenancePayload {
  id?: number | string | null;
  asset_id: number | string;
  maintenance_date: string;
  description: string;
  cost?: number | string | null;
  vendor_name?: string | null;
  next_due_date?: string | null;
  status?: AssetMaintenanceStatus;
  remarks?: string | null;
  created_by?: number | string | null;
}

export interface AssetDisposalPayload {
  asset_id: number | string;
  disposal_type: AssetDisposalType;
  disposal_date: string;
  disposal_value?: number | string | null;
  reason?: string | null;
  approved_by?: string | null;
  remarks?: string | null;
  created_by?: number | string | null;
}
