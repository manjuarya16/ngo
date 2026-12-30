// ─────────────────────────────────────────────────────────────
// ENUMS / UNION TYPES
// ─────────────────────────────────────────────────────────────

export type AssetAcquisitionType =
  | "Purchase"
  | "Donation_InKind"
  | "Self_Entry";

export type AssetCondition =
  | "Good"
  | "Fair"
  | "Poor"
  | "Damaged"
  | "Under Repair";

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

// ─────────────────────────────────────────────────────────────
// ASSET MASTER (hierarchy like stock_master)
// ─────────────────────────────────────────────────────────────

export interface AssetMaster {
  id: number;
  parent_id: number | null;
  parent_name?: string | null;
  type_name: string;
  description?: string | null;
  status: string;
  created_at?: string;
  updated_at?: string;
}

export interface AssetMasterPayload {
  id?: number | null;
  parent_id?: number | null;
  type_name: string;
  description?: string | null;
  status?: string;
}

// ─────────────────────────────────────────────────────────────
// ASSET ITEMS (quantity-tracked like stock_items)
// ─────────────────────────────────────────────────────────────

export interface AssetItem {
  id: number;
  code: string;
  name: string;
  category_id?: number | null;
  category_name?: string | null;
  asset_master_id?: number | null;
  unit: string;
  current_qty: number;
  location?: string | null;
  condition?: string | null;
  reason?: string | null;
  status: string;
  created_at?: string;
  updated_at?: string;
  payment_mode?: string | null;
  invoice_file?: string | null;
}

export interface AssetItemPayload {
  id?: number | null;
  code?: string;
  name: string;
  category_id: number | string;
  asset_master_id?: number | string | null;
  unit?: string;
  current_qty?: number;
  location?: string | null;
  condition?: string | null;
  reason?: string | null;
  status?: string;
  payment_mode?: string | null;
  invoice_file?: string | null;
}

export interface AssetItemSummary {
  total_items: number;
  active_items: number;
  low_qty_items: number;
  total_current_qty: number;
}

// ─────────────────────────────────────────────────────────────
// ASSET IN (like stock_in)
// ─────────────────────────────────────────────────────────────

export interface AssetInRecord {
  id: number;
  item_id: number;
  item_name?: string;
  item_code?: string;
  category_id?: number | null;
  category_name?: string | null;
  qty: number;
  unit_cost: number;
  total_cost?: number;
  source: string;
  vendor_donor_name?: string | null;
  invoice_no?: string | null;
  received_date: string;
  remarks?: string | null;
  created_at?: string;
  donation_item_id?: number | null;
  payment_mode?: string | null;
  invoice_file?: string | null;
}

export interface AssetInPayload {
  item_id: number | string;
  qty: number;
  unit_cost?: number;
  source: "Purchase" | "Donation" | "Self_Entry";
  vendor_donor_name?: string | null;
  invoice_no?: string | null;
  received_date: string;
  remarks?: string | null;
  created_by?: number | null;
  donation_item_id?: number | null;
  payment_mode?: string | null;
  invoice_file?: string | null;
}

// ─────────────────────────────────────────────────────────────
// ASSET LEDGER (like stock_ledger)
// ─────────────────────────────────────────────────────────────

export interface AssetLedgerEntry {
  id: number;
  item_id: number;
  item_name?: string;
  item_code?: string;
  txn_type: "IN" | "OUT";
  qty: number;
  balance_after: number;
  ref_id: number;
  txn_datetime: string;
  remarks?: string | null;
}

// ─────────────────────────────────────────────────────────────
// ASSET CATEGORY
// ─────────────────────────────────────────────────────────────

export interface AssetCategory {
  id: number;
  name: string;
  description?: string | null;
  status: string;
  created_at?: string;
}

export interface AssetCategoryPayload {
  id?: number | null;
  name: string;
  description?: string | null;
  status?: string;
}

// ─────────────────────────────────────────────────────────────
// ASSET
// ─────────────────────────────────────────────────────────────

export interface Asset {
  id: number;
  asset_code: string;
  asset_name: string;
  category_id?: number | null;
  category_name?: string | null;
  acquisition_type: AssetAcquisitionType;
  acquisition_date?: string | null;
  purchase_cost?: number | string | null;
  current_value?: number | string | null;
  vendor_name?: string | null;
  invoice_number?: string | null;
  donation_item_id?: number | null;
  donated_item_name?: string | null;
  branch_id?: number | null;
  branch_name?: string | null;
  location_detail?: string | null;
  assigned_to_user_id?: number | null;
  assigned_to_name?: string | null;
  asset_condition: AssetCondition;
  status: AssetStatus;
  serial_number?: string | null;
  model_number?: string | null;
  warranty_expiry?: string | null;
  notes?: string | null;
  created_at?: string;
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

export interface AssetSummary {
  total_assets: number;
  active_assets: number;
  under_maintenance: number;
  disposed_assets: number;
  total_purchase_cost: number | string;
  total_current_value: number | string;
}

// ─────────────────────────────────────────────────────────────
// PENDING IN-KIND DONATION ITEMS
// ─────────────────────────────────────────────────────────────

export interface PendingInKindItem {
  donation_item_id: number;
  donation_id: number;
  donor_name: string;
  item_name: string;
  quantity: number | string;
  unit: string;
  estimated_value: number | string;
  donation_date: string;
}

// ─────────────────────────────────────────────────────────────
// ASSET MOVEMENT
// ─────────────────────────────────────────────────────────────

export interface AssetMovement {
  id: number;
  asset_id: number;
  asset_code?: string;
  asset_name?: string;
  movement_type: AssetMovementType;
  from_location?: string | null;
  to_location?: string | null;
  from_user_id?: number | null;
  to_user_id?: number | null;
  from_branch_id?: number | null;
  to_branch_id?: number | null;
  to_branch_name?: string | null;
  movement_date: string;
  remarks?: string | null;
  created_at?: string;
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

// ─────────────────────────────────────────────────────────────
// ASSET MAINTENANCE
// ─────────────────────────────────────────────────────────────

export interface AssetMaintenance {
  id: number;
  asset_id: number;
  asset_code?: string;
  asset_name?: string;
  maintenance_date: string;
  description: string;
  cost?: number | string | null;
  vendor_name?: string | null;
  next_due_date?: string | null;
  status: AssetMaintenanceStatus;
  remarks?: string | null;
  created_at?: string;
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

// ─────────────────────────────────────────────────────────────
// ASSET DISPOSAL
// ─────────────────────────────────────────────────────────────

export interface AssetDisposal {
  id: number;
  asset_id: number;
  asset_code?: string;
  asset_name?: string;
  disposal_type: AssetDisposalType;
  disposal_date: string;
  disposal_value?: number | string | null;
  reason?: string | null;
  approved_by?: string | null;
  remarks?: string | null;
  created_at?: string;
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

// ─────────────────────────────────────────────────────────────
// ASSET OUT
// ─────────────────────────────────────────────────────────────

export interface AssetOutRecord {
  id: number;
  item_id: number;
  item_name?: string;
  item_code?: string;
  category_name?: string;
  qty: number;
  issue_date: string;
  issued_to?: string | null;
  purpose?: string | null;
  project_id?: string | null;
  project_name?: string | null;
  source?: string;
  approved_by?: string | null;
  remarks?: string | null;
  created_at?: string;
}

export interface AssetOutPayload {
  item_id: number | string;
  qty: number;
  issue_date: string;
  issued_to?: string | null;
  purpose?: string | null;
  project_id?: string | null;
  project_name?: string | null;
  source?: string;
  approved_by?: string | null;
  remarks?: string | null;
  created_by?: number | string | null;
}

// ─────────────────────────────────────────────────────────────
// UI COMPONENT PROPS
// ─────────────────────────────────────────────────────────────

export interface StatCardProps {
  label: string;
  value: string | number;
  icon: string;
  bg: string;
  iconColor: string;
}

export interface PaginationProps {
  currentPage: number;
  totalPages: number;
  startIndex: number;
  totalItems: number;
  itemsPerPage: number;
  onPageChange: (page: number) => void;
}

export interface ValidationResult {
  isValid: boolean;
  errors: Record<string, string>;
}

export interface HistoryData {
  item: {
    id: number;
    code: string;
    name: string;
    current_qty: number;
    unit: string;
    location: string;
    condition: string;
    status: string;
    category_name?: string;
  };
  donorHistory: Array<{
    asset_in_id: number;
    qty: number;
    unit_cost: number;
    received_date: string;
    remarks: string;
    vendor_donor_name: string;
    invoice_no: string;
    donation_id: number;
    donation_no: string;
    donation_date: string;
    donor_id: number;
    donor_name: string;
    donor_code: string;
  }>;
  projectHistory: Array<{
    asset_out_id: number;
    qty: number;
    issue_date: string;
    issued_to: string;
    purpose: string;
    remarks: string;
    unit_cost: number;
    project_id: string;
    project_name: string;
    project_code: string;
  }>;
  ledger: Array<{
    id: number;
    item_id: number;
    item_code: string;
    item_name: string;
    txn_type: string;
    qty: number;
    balance_after: number;
    remarks: string;
    txn_datetime: string;
  }>;
}

// ─────────────────────────────────────────────────────────────
// ZUSTAND STORE
// ─────────────────────────────────────────────────────────────

export interface AssetStore {
  // existing state
  assets: Asset[];
  selectedAsset: Asset | null;
  categories: AssetCategory[];
  movements: AssetMovement[];
  maintenanceRecords: AssetMaintenance[];
  disposals: AssetDisposal[];
  summary: AssetSummary | null;
  pendingInKindItems: PendingInKindItem[];
  loading: boolean;
  error: string | null;

  // asset master state
  assetMasters: AssetMaster[];
  // asset items state
  assetItems: AssetItem[];
  assetItemsTotal: number;
  selectedAssetItem: AssetItem | null;
  assetItemSummary: AssetItemSummary | null;
  assetStats: Record<string, number> | null;
  // asset in / ledger state
  assetInRecords: AssetInRecord[];
  assetInTotal: number;
  assetOutRecords: AssetOutRecord[];
  assetLedger: AssetLedgerEntry[];

  // asset master actions
  fetchAllAssetMaster: () => Promise<void>;
  addAssetMaster: (data: AssetMasterPayload) => Promise<void>;
  updateAssetMaster: (data: AssetMasterPayload) => Promise<void>;
  deleteAssetMaster: (id: number | string) => Promise<void>;

  // asset items actions
  fetchAssetItems: () => Promise<void>;
  fetchAssetItemsPaginated: (page: number, limit: number, search?: string, categoryId?: string) => Promise<void>;
  fetchAssetItemById: (id: number | string) => Promise<void>;
  fetchAssetItemHistory: (id: number | string) => Promise<any>;
  addAssetItem: (data: AssetItemPayload) => Promise<any>;
  updateAssetItem: (data: AssetItemPayload) => Promise<boolean>;
  deleteAssetItem: (id: number | string) => Promise<boolean>;
  fetchAssetItemSummary: () => Promise<void>;

  // asset in / ledger actions
  fetchAssetIn: () => Promise<void>;
  fetchAssetInPaginated: (page: number, limit: number, search?: string) => Promise<void>;
  addAssetIn: (data: AssetInPayload) => Promise<boolean>;
  fetchAssetLedger: (itemId?: number | string) => Promise<void>;
  // asset out actions
  fetchAssetOut: (itemId?: number | string) => Promise<void>;
  addAssetOut: (data: AssetOutPayload) => Promise<boolean>;

  // category actions
  fetchCategories: () => Promise<void>;
  saveCategory: (data: AssetCategoryPayload) => Promise<boolean>;
  deleteCategory: (id: number) => Promise<boolean>;

  // asset actions
  fetchAssets: (filters?: {
    status?: string;
    category_id?: number;
    branch_id?: number;
  }) => Promise<void>;
  fetchAssetById: (id: number | string) => Promise<Asset | null>;
  saveAsset: (data: AssetPayload) => Promise<number | null>;
  deleteAsset: (id: number | string) => Promise<boolean>;
  fetchSummary: () => Promise<void>;
  fetchPendingInKindItems: () => Promise<void>;

  // movement actions
  fetchMovements: (assetId?: number | string) => Promise<void>;
  addMovement: (data: AssetMovementPayload) => Promise<boolean>;

  // maintenance actions
  fetchMaintenance: (assetId?: number | string) => Promise<void>;
  saveMaintenance: (data: AssetMaintenancePayload) => Promise<boolean>;
  deleteMaintenance: (id: number | string) => Promise<boolean>;

  // disposal actions
  fetchDisposals: (assetId?: number | string) => Promise<void>;
  addDisposal: (data: AssetDisposalPayload) => Promise<boolean>;

  // helpers
  setSelectedAsset: (asset: Asset | null) => void;
}
