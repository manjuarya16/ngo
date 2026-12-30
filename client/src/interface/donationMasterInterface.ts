import type React from "react";

// ─── Core entity ────────────────────────────────────────────────────────────

export interface DonationMaster {
  id: number;
  donation_type_id?: number;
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
  children_count?: number;
}

// ─── Form state ──────────────────────────────────────────────────────────────

export interface DonationMasterFormState extends Partial<DonationMaster> {
  categoryName?: string;
  type_names?: string[];
}

// ─── API payloads ────────────────────────────────────────────────────────────

export interface DonationMasterPayload {
  id?: number | string;
  parent_id: number | string | null;
  type_name: string;
  code?: string;
  sort_order?: number | string;
  description: string;
  status: string;
}

export interface AddCategoryTypeBody {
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

export interface SaveDonationCategoryPayload {
  id?: number | string;
  category_name: string;
  category_description?: string;
  status?: string;
}

export interface UpdateDonationCategoryPayload {
  id: number | string;
  category_name: string;
  category_description?: string;
  status?: string;
}

// ─── UI / helper types ───────────────────────────────────────────────────────

export interface DonationMasterIconStyle {
  icon: string;
  bg: string;
  color: string;
}

export interface DonationMasterHierarchyOption {
  id: number;
  type_name: string;
}

// ─── Component prop types ────────────────────────────────────────────────────

export interface FormFieldsProps {
  data: DonationMasterFormState;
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

export interface MainCategoryTableProps {
  categories: DonationMaster[];
  allMasters: DonationMaster[];
}

export interface SubCategoryTableProps {
  subItems: DonationMaster[];
  allMasters: DonationMaster[];
  parentItem: DonationMaster;
  onDelete: (id: number) => void;
}

export interface DonationMasterStatCard {
  count: number;
  label: string;
  icon: string;
  bg: string;
  iconColor: string;
}

export interface DonationMasterStatsProps {
  cards: DonationMasterStatCard[];
}

export interface DonationMasterToolbarProps {
  onAddNew: () => void;
}

export interface DonationMasterFiltersProps {
  categories: DonationMaster[];
  selectedCategory: string;
  onCategoryChange: (value: string) => void;
  selectedStatus: string;
  onStatusChange: (value: string) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
}

export interface DonationMasterStatisticsProps {
  masters: DonationMaster[];
}

export interface DonationMasterListingProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  searchCategory: string;
  onCategoryChange: (value: string) => void;
  masters: DonationMaster[];
  loading: boolean;
  onDrillIn: (master: DonationMaster) => void;
  onDelete: (id: number) => void;
}

export interface DonationMasterValuesProps {
  category: DonationMaster;
  values: DonationMaster[];
  loading: boolean;
  onDrillIn: (value: DonationMaster) => void;
  onDelete: (id: number) => void;
  onBack: () => void;
}

export interface DonationMasterSubValuesProps {
  category: DonationMaster;
  parentValue: DonationMaster;
  subValues: DonationMaster[];
  loading: boolean;
  onDelete: (id: number) => void;
  onBack: () => void;
}

// ─── Store interface ─────────────────────────────────────────────────────────

export interface DonationMasterStore {
  masters: DonationMaster[];
  categories: DonationMaster[];
  items: DonationMaster[];
  subItems: DonationMaster[];
  selectedMaster: DonationMaster | null;
  loading: boolean;
  error: string | null;

  getAllMasters: () => Promise<void>;
  getMasterById: (id: number | string) => Promise<void>;
  getCategories: () => Promise<void>;
  getItemsByCategory: (categoryId: number | string) => Promise<void>;
  getSubItemsByParent: (parentId: number | string) => Promise<void>;
  addMaster: (data: DonationMasterPayload) => Promise<void>;
  createCategoryType: (data: AddCategoryTypeBody) => Promise<void>;
  createCategory: (data: SaveDonationCategoryPayload) => Promise<void>;
  updateMaster: (data: DonationMasterPayload) => Promise<void>;
  updateCategory: (data: UpdateDonationCategoryPayload) => Promise<void>;
  deleteMaster: (id: number | string) => Promise<void>;
  resetSelectedMaster: () => void;
  setLoading: (loading: boolean) => void;
}
