export type StockItemCategory =
  | "Food"
  | "Medicine"
  | "Clothing"
  | "Education"
  | "Hygiene";

export type StockUnit =
  | "Kg"
  | "Gram"
  | "Quintal"
  | "Ton"
  | "Litre"
  | "ML"
  | "Piece"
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
  | "Vial";

export type StockInSource =
  | "Purchase"
  | "Donation"
  | "CSR"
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

export interface StockItemPayload {
  id?: number | string;
  code?: string;
  name: string;
  category: StockItemCategory;
  unit: StockUnit;
  current_stock?: number | string;
  min_stock?: number | string;
  location?: string | null;
  status?: "Active" | "Inactive";
  consumable_type?: string | null;
  item_type?: string | null;
  // New: link to beneficiary_master for auto-tracking
  benefit_category_id?: number | string | null;
  benefit_item_id?: number | string | null;
}

export interface StockInPayload {
  item_id: number | string;
  qty: number | string;
  unit_cost?: number | string | null;
  source: StockInSource;
  vendor_donor_name?: string | null;
  invoice_no?: string | null;
  received_date: string;
  remarks?: string | null;
  created_by?: number | string | null;
  donation_item_id?: number | string | null;
  linked_donation_id?: number | string | null;
  payment_mode?: string | null;
  invoice_file?: string | null;
}

export interface StockOutPayload {
  id?: number | string;
  item_id: number | string;
  beneficiary_id?: string | number | null;
  qty: number | string;
  purpose: StockOutPurpose;
  issue_date: string;
  issued_by?: string | null;
  remarks?: string | null;
  // Optional override: if the UI sends these, use them;
  // otherwise fall back to the stock_item's stored benefit IDs
  benefit_category_id?: number | string | null;
  benefit_item_id?: number | string | null;
  project_id?: string | null;
  budget_id?: string | null;
  unit_cost?: number | string | null;
  payment_mode?: string | null;
  source?: string | null;
}

// Batch stock in — one receipt with multiple line items
export interface StockInLinePayload {
  item_id: number | string;
  qty: number | string;
  unit_cost?: number | string | null;
  donation_item_id?: number | string | null;
  linked_donation_id?: number | string | null;
  expiry_date?: string | null;
}

export interface StockInBatchPayload {
  source: StockInSource;
  vendor_donor_name?: string | null;
  invoice_no?: string | null;
  received_date: string;
  remarks?: string | null;
  created_by?: number | string | null;
  payment_mode?: string | null;
  invoice_file?: string | null;
  added_by?: string | null;
  entry_reason?: string | null;
  lines: StockInLinePayload[];
}
