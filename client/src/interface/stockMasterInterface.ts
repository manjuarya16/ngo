import type React from "react";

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
  unit?: string;
  location?: string;
  opening_quantity?: string | number;
  consumable_type?: string | null;
  expiry_date?: string | null;
}

export interface SaveStockCategoryPayload {
  id?: number | string;
  category_name: string;
  category_description?: string;
  status?: string;
}

export interface EditField {
  label: string;
  key: string;
  type:
    | "text"
    | "email"
    | "number"
    | "date"
    | "textarea"
    | "dropdown"
    | "radio"
    | "checkbox"
    | "file"
    | "url";
  order: number;
  className?: string;
  options?: { label: string; value: string; isDisabled?: boolean }[];
  required?: boolean;
  placeholder?: string;
}

export interface FormFieldProps {
  field: EditField;
  value: any;
  onChange: (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) => void;
  error?: string;
}

export interface FormFieldsProps {
  data: Partial<StockMaster> & {
    categoryName?: string;
    type_names?: string[];
  };
  onChange: (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) => void;
  onTypeNameChange: (index: number, value: string) => void;
  onAddType: () => void;
  onRemoveType: (index: number) => void;
  errors?: Record<string, string>;
  isEdit?: boolean;
  isParentCategoryEdit?: boolean;
}

export interface StockMasterPayload {
  id?: number | string;
  parent_id: number | string | null;
  type_name: string;
  code?: string;
  sort_order?: number | string;
  description: string;
  status: "A" | "I";
  unit?: string | null;
  location?: string | null;
  opening_quantity?: string | number | null;
  consumable_type?: string | null;
  expiry_date?: string | null;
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
  unit?: string | null;
  location?: string | null;
  opening_quantity?: string | number | null;
  consumable_type?: string | null;
  expiry_date?: string | null;
}

export interface StockMasterStore {
  masters: StockMaster[];
  categories: StockMaster[];
  items: StockMaster[];
  selectedMaster: StockMaster | null;
  loading: boolean;
  error: string | null;

  getAllMasters: () => Promise<void>;
  getMasterById: (id: number | string) => Promise<void>;
  getCategories: () => Promise<void>;
  getItemsByCategory: (categoryId: number | string) => Promise<void>;
  addMaster: (data: StockMasterPayload) => Promise<void>;
  createCategoryType: (data: StockCategoryTypePayload) => Promise<void>;
  updateMaster: (data: StockMasterPayload) => Promise<void>;
  deleteMaster: (id: number | string) => Promise<void>;
  resetSelectedMaster: () => void;
  setLoading: (loading: boolean) => void;
}

export type StatusFilter = "All" | "A" | "I";
export type MasterLevel = "category" | "type" | "sub";
export type IconButtonTone = "primary" | "success" | "danger";
export type TreeSubType = StockMaster;
export type TreeType = StockMaster & { subTypes: TreeSubType[] };
export type TreeCategory = StockMaster & { types: TreeType[] };

export type MasterFormState = {
  type_name: string;
  description: string;
  sort_order: string;
  status: "A" | "I";
  unit?: string;
  location?: string;
  opening_quantity?: string | number;
  consumable_type?: string;
  expiry_date?: string;
};

export type FormMode = {
  level: MasterLevel;
  mode: "add" | "edit";
  category?: TreeCategory;
  type?: TreeType;
  item?: StockMaster;
};
