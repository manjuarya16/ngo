export interface StockMaster {
  id: number;
  stock_type_id?: number;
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

export interface StockMasterPayload {
  id?: number | string;
  parent_id: number | string | null;
  type_name: string;
  code?: string;
  sort_order?: number | string;
  description: string;
  status: string;
  unit?: string | null;
  location?: string | null;
  opening_quantity?: string | number | null;
}

export interface StockCategoryTypePayload {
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

export interface StockTypeDetails {
  id: number;
  stock_type_id: number;
  parent_id: number | null;
  type_name: string;
  description: string;
  status: string;
  created_at: string;
  unit?: string | null;
  location?: string | null;
  opening_quantity?: string | number | null;
}

export interface AddStockCategoryTypeBody {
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
  unit?: string | null;
  location?: string | null;
  opening_quantity?: string | number | null;
  consumable_type?: string | null;
  expiry_date?: string | null;
}
