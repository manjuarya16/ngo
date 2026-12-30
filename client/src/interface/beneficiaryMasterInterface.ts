import type React from "react";

export interface BeneficiaryMaster {
  id: number;
  beneficiary_type_id?: number;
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

export interface SaveBeneficiaryCategoryPayload {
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
  data: Partial<BeneficiaryMaster> & {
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

export interface BeneficiaryMasterPayload {
  id?: number | string;
  parent_id: number | string | null;
  type_name: string;
  code?: string;
  sort_order?: number | string;
  description: string;
  status: string;
}

export interface BeneficiaryCategoryTypePayload {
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

export interface BeneficiaryMasterStore {
  masters: BeneficiaryMaster[];
  categories: BeneficiaryMaster[];
  items: BeneficiaryMaster[];
  selectedMaster: BeneficiaryMaster | null;
  loading: boolean;
  error: string | null;

  getAllMasters: () => Promise<void>;
  getMasterById: (id: number | string) => Promise<void>;
  getCategories: () => Promise<void>;
  getItemsByCategory: (categoryId: number | string) => Promise<void>;
  addMaster: (data: BeneficiaryMasterPayload) => Promise<void>;
  createCategoryType: (data: BeneficiaryCategoryTypePayload) => Promise<void>;
  updateMaster: (data: BeneficiaryMasterPayload) => Promise<void>;
  deleteMaster: (id: number | string) => Promise<void>;
  resetSelectedMaster: () => void;
  setLoading: (loading: boolean) => void;
}
export type StatusFilter = "All" | "A" | "I";
export type MasterLevel = "category" | "type" | "sub";
export type IconButtonTone = "primary" | "success" | "danger";
export type TreeSubType = BeneficiaryMaster;
export type TreeType = BeneficiaryMaster & { subTypes: TreeSubType[] };
export type TreeCategory = BeneficiaryMaster & { types: TreeType[] };

export type MasterFormState = {
  type_name: string;
  code: string;
  description: string;
  sort_order: string;
  status: "A" | "I";
};

export type FormMode = {
  level: MasterLevel;
  mode: "add" | "edit";
  category?: TreeCategory;
  type?: TreeType;
  item?: BeneficiaryMaster;
};
export interface SearchableOption {
  label: string;
  value: string | number;
}

export interface SearchableSelectProps {
  options: SearchableOption[];
  value: string | number | null;
  onChange: (value: number | null) => void;
  placeholder?: string;
  disabled?: boolean;
  error?: boolean;
}

export interface BeneficiaryTrackingFormFieldsProps {
  id?: string;
  errors: Record<string, string>;
  beneficiarySearch: string;
  setBeneficiarySearch: (val: string) => void;
  beneficiary: any;
  setBeneficiary: (val: any) => void;
  beneficiaryError: string | null;
  showResults: boolean;
  setShowResults: (val: boolean) => void;
  searchResults: any[];
  setSearchResults: (val: any[]) => void;
  clearFieldError: (field: string) => void;
  getCategoryName: (categoryId: number | string | null | undefined) => string;
  highlightMatch: (text: string, query: string) => React.ReactNode;
  handleSelectBeneficiary: (b: any) => void;

  selectedCategory: number | null;
  setSelectedCategory: (val: number | null) => void;
  stockEntryType: string;
  setStockEntryType: (val: string) => void;
  quantity: number | string | "";
  setQuantity: (val: number | string | "") => void;
  unit: string;
  setUnit: (val: string) => void;
  distributionDate: string;
  setDistributionDate: (val: string) => void;
  remarks: string;
  setRemarks: (val: string) => void;
  paymentMode: string;
  setPaymentMode: (val: string) => void;
  source?: string;
  setSource?: (val: string) => void;
  selectedItem: number | null;
  setSelectedItem: (val: number | null) => void;
  categories: any[];
  items: any[];
  stockItems: any[];
  detectUnit: (categoryName: string, itemName: string) => string;
  addBenefitToHistory: () => void;
  isSubmitting: boolean;
  isUpdating: boolean;
  editingHistoryIndex: number | null;
  isBeneficiaryActive: boolean;
  currentUserName: string;

  history: any[];
  handleEditHistoryItem: (idx: number) => void;
  handleDeleteHistoryItem: (idx: number) => void;
  resetDistributionForm: () => void;
}
