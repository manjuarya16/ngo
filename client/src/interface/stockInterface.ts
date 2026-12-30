export type StockItemCategory =
  | "Food"
  | "Medicine"
  | "Clothing"
  | "Education"
  | "Hygiene"
  | (string & {});

export type StockUnit =
  | "Kg"
  | "Gram"
  | "Quintal"
  | "Ton"
  | "Litre"
  | "ML"
  | "Piece"
  | "Pcs"
  | "Box"
  | "Packet"
  | "Bag"
  | "Bottle"
  | "Pair"
  | "Bundle"
  | "Dozen"
  | "Set"
  | "Meter"
  | "Sheet"
  | "Tablet"
  | "Strip"
  | "Vial"
  | "INR"
  | "Session";

export type StockInSource =
  | "Purchase"
  | "Donation"
  | "Self Purchase"
  | "Self Entry"
  | "Update Master"
  | "Stock Master";

export type StockOutPurpose =
  | "Monthly Ration"
  | "Emergency Relief"
  | "Medical Aid"
  | "Educational Kit"
  | "Clothing Drive"
  | "Other";

export interface StockItem {
  id?: number;
  code?: string;
  name: string;
  category: StockItemCategory;
  serial_no?: string | null;
  unit: StockUnit;
  current_stock?: number | string;
  min_stock?: number | string;
  location?: string;
  status?: "Active" | "Inactive" | "A" | "I";
  stock_status?: string;
  created_at?: string;
  updated_at?: string;
  consumable_type?: string;
  item_type?: "Consumable" | "Non-Consumable" | "Finance" | string;
  benefit_category_id?: number | string | null;
  benefit_item_id?: number | string | null;
  benefit_category_name?: string;
  benefit_item_name?: string;
  asset_item_id?: number | string | null;
}

export type StockItemPayload = Omit<
  StockItem,
  "stock_status" | "created_at" | "updated_at"
>;

export interface StockIn {
  id?: number;
  item_id: number | string;
  item_code?: string;
  item_name?: string;
  unit?: string;
  qty: number | string;
  unit_cost?: number | string;
  total_cost?: number | string;
  source: StockInSource;
  vendor_donor_name?: string;
  invoice_no?: string;
  received_date: string;
  remarks?: string;
  created_by?: number | string | null;
  created_at?: string;
  donation_item_id?: number | string | null;
  linked_donation_id?: number | string | null;
  donor_name?: string | null;
  donated_item_name?: string | null;
  payment_mode?: string | null;
  invoice_file?: string | null;
}

export type StockInPayload = StockIn;

export interface PendingDonationItem {
  donation_item_id: number;
  donation_id: number;
  donor_name: string;
  item_name: string;
  qty: number | string;
  unit: string;
  donation_date: string;
}

export interface StockOut {
  id?: number;
  item_id: number | string;
  item_code?: string;
  item_name?: string;
  unit?: string;
  beneficiary_id?: string | number;
  beneficiary_name?: string;
  benefit_category_id?: number | string | null;
  benefit_item_id?: number | string | null;
  qty: number | string;
  purpose: StockOutPurpose;
  issue_date: string;
  issued_by?: string;
  remarks?: string;
  created_at?: string;
  project_id?: string;
  budget_id?: string;
  unit_cost?: number | string;
  payment_mode?: string | null;
  source?: string;
}

export interface StockLedger {
  id?: number;
  item_id: number | string;
  item_code?: string;
  item_name?: string;
  unit?: string;
  txn_type: string;
  qty: number | string;
  balance_after: number | string;
  ref_id: number | string;
  txn_datetime: string | null;
  remarks?: string;
}

export interface StockSummary {
  total_items: number;
  total_stock: number | string;
  low_stock_items: number;
  low_stock?: number | string;
  inactive_items: number;
}

export interface StockItemDetailStats {
  total_received?: number | string;
  total_issued?: number | string;
  total_stock_value?: number | string;
  average_unit_cost?: number | string;
  last_received_date?: string | null;
  last_issued_date?: string | null;
  receipt_count?: number | string;
  issue_count?: number | string;
}

export interface StockItemBeneficiarySummary {
  beneficiary_name?: string;
  beneficiary_code?: string;
  total_qty?: number | string;
  total_value?: number | string;
  issue_count?: number | string;
  last_issued?: string;
  purpose?: string;
}

export interface StockItemDonorSummary {
  donor_name?: string;
  total_donated?: number | string;
  donation_count?: number | string;
  last_donation_date?: string;
  linked_donation_id?: string;
}

export interface StockItemProjectSummary {
  project_name?: string;
  project_code?: string;
  project_id?: string;
  total_qty_used?: number | string;
  issue_count?: number | string;
  budget_category?: string;
  budget_id?: string;
  last_issue_date?: string;
}

export interface StockItemFundSummary {
  fund_name?: string;
  project_id?: string;
  project_code?: string;
  budget_id?: string;
  allocated?: number | string;
  consumed?: number | string;
  remaining?: number | string;
  qty_charged?: number | string;
}

export interface StockItemFundCharge {
  txn_date?: string;
  transaction_ref?: string;
  fund_name?: string;
  budget_id?: string;
  qty?: number | string;
  unit_cost?: number | string;
  value_charged?: number | string;
}

export interface StockItemActivity {
  type: "IN" | "OUT" | string;
  ref_id?: number | string;
  activity_date?: string;
  qty?: number | string;
  unit_cost?: number | string;
  party?: string;
  title?: string;
  remarks?: string;
}

export interface StockItemDetail {
  item: StockItem;
  stats: StockItemDetailStats;
  ledger: StockLedger[];
  stock_in: StockIn[];
  stock_out: StockOut[];
  beneficiaries: StockItemBeneficiarySummary[];
  donors: StockItemDonorSummary[];
  projects: StockItemProjectSummary[];
  funds: StockItemFundSummary[];
  fund_charges: StockItemFundCharge[];
  activity: StockItemActivity[];
  adjustments: any[];
  audit_history: any[];
  documents: any[];
}

export interface BenefitMasterOption {
  id: number;
  type_name: string;
  name?: string;
  description?: string | null;
  category_type?: number | string;
}

// Batch Stock In - one receipt with multiple line items
export interface StockInLine {
  item_id: number | string;
  qty: number | string;
  unit_cost?: number | string;
  donation_item_id?: number | string | null;
  linked_donation_id?: number | string | null;
  expiry_date?: string | null;
  // UI-only helpers (not sent to server)
  _item_code?: string;
  _item_name?: string;
  _unit?: string;
  _available_stock?: number;
  _cat_id?: string;
  _type_id?: string;
  _sub_id?: string;
}

export interface StockInBatch {
  source: StockInSource;
  vendor_donor_name?: string;
  invoice_no?: string;
  received_date: string;
  remarks?: string;
  payment_mode?: string | null;
  invoice_file?: string | null;
  added_by?: string | null;
  entry_reason?: string | null;
  lines: StockInLine[];
}

// Donor history
export interface StockDonor {
  donor_name: string;
  total_receipts: number | string;
  last_date: string;
}

export interface DonationFundOption {
  donation_id: number;
  receipt_no: string;
  donor_name: string;
  amount: number;
  utilized: number;
  balance: number;
}

export interface NgoFundTransaction {
  id?: number;
  txn_date: string;
  description: string;
  fund_source: string;
  txn_type: "Grant" | "Donation" | "Income" | "Expense";
  amount: number;
  reference_no?: string | null;
  running_balance?: number;
  payment_mode?: string | null;
}

export interface NgoFundSource {
  fund_source: string;
  amount: number;
}

export interface NgoFundUtilisation {
  id: number;
  receipt_no: string;
  fund_source: string;
  txn_type: string;
  amount: number;
  spent: number;
}

export interface NgoFundSummary {
  totalReceived: number; // FY only
  totalReceivedAllTime: number; // all time
  totalSpent: number;
  balance: number;
  activeSources: number;
}

export interface NgoFundsData {
  summary: NgoFundSummary;
  transactions: NgoFundTransaction[];
  sources: NgoFundSource[];
  utilisation: NgoFundUtilisation[];
}

export interface StockStore {
  items: StockItem[];
  paginatedItems: StockItem[];
  itemsTotal: number;
  itemsTotalStockQty: number;
  stockIn: StockIn[];
  stockInTotal: number;
  stockOut: StockOut[];
  stockOutTotal: number;
  ledger: StockLedger[];
  summary: StockSummary | null;
  loading: boolean;
  error: string | null;
  pendingDonationItems: PendingDonationItem[];
  stockDonors: StockDonor[];
  donorHistory: StockIn[];
  getItems: () => Promise<void>;
  getItemsPaginated: (
    page: number,
    limit: number,
    search?: string,
    categoryId?: string,
    itemType?: string,
  ) => Promise<void>;
  getItemById: (id: number | string) => Promise<StockItem | null>;
  getItemDetail: (id: number | string) => Promise<StockItemDetail | null>;
  addItem: (data: StockItemPayload) => Promise<number | null>;
  updateItem: (data: StockItemPayload) => Promise<number | null>;
  deleteItem: (id: number | string) => Promise<void>;
  getStockIn: () => Promise<void>;
  getStockInPaginated: (
    page: number,
    limit: number,
    search?: string,
  ) => Promise<void>;
  addStockIn: (data: StockIn) => Promise<number | null>;
  // addStockIn: (data: StockInPayload) => Promise<number | null>;
  // addStockInBatch: (data: StockInBatch) => Promise<boolean>;
  getStockOut: () => Promise<void>;
  getStockOutPaginated: (
    page: number,
    limit: number,
    search?: string,
  ) => Promise<void>;
  addStockOut: (data: StockOut) => Promise<number | null>;
  updateStockOut: (
    id: number | string,
    data: Partial<StockOut>,
  ) => Promise<boolean>;
  deleteStockOut: (id: number | string) => Promise<void>;
  getLedger: (itemId?: number | string) => Promise<void>;
  getSummary: () => Promise<void>;
  addStockInBatch: (data: StockInBatch) => Promise<boolean>;
  benefitCategories: BenefitMasterOption[];
  benefitItems: BenefitMasterOption[];
  fetchBenefitCategories: () => Promise<void>;
  fetchBenefitItems: (categoryId: number | string) => Promise<void>;
  fetchPendingDonationItems: () => Promise<void>;
  fetchStockDonors: () => Promise<void>;
  fetchDonorHistory: (donorName: string) => Promise<void>;
  donationFunds: DonationFundOption[];
  fetchDonationFunds: () => Promise<void>;

  ngoFunds: NgoFundsData | null;
  fetchNgoFunds: () => Promise<void>;
  addNgoFundTransaction: (data: NgoFundTransaction) => Promise<boolean>;
}
