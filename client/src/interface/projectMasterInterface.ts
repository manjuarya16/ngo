export type ProjectMasterType = "type" | "category" | "budget_category";

export interface ProjectMaster {
  id: number;
  project_master_id?: string;
  master_type: ProjectMasterType;
  name: string;
  description?: string;
  color?: string;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface ProjectMasterPayload {
  id?: number | string;
  master_type: ProjectMasterType;
  name: string;
  description?: string;
  color?: string;
  status: "A" | "I";
}

export interface ProjectMasterFormEntry {
  name: string;
  status: "A" | "I" | string;
}

export interface ProjectMasterFormState {
  master_type: ProjectMasterType;
  entries: ProjectMasterFormEntry[];
}

export interface ProjectMasterFieldsProps {
  data: ProjectMasterFormState;
  onMasterTypeChange: (value: ProjectMasterType) => void;
  onRowChange: (
    index: number,
    name: keyof ProjectMasterFormEntry,
    value: string,
  ) => void;
  onAddRow: () => void;
  onRemoveRow: (index: number) => void;
  errors?: Record<string, string>;
  isEdit?: boolean;
}

export interface ProjectMasterStore {
  masters: ProjectMaster[];
  selectedMaster: ProjectMaster | null;
  loading: boolean;
  error: string | null;
  getAllMasters: () => Promise<void>;
  getMasterById: (id: number | string) => Promise<void>;
  addMaster: (
    data: ProjectMasterPayload | ProjectMasterPayload[],
  ) => Promise<void>;
  updateMaster: (data: ProjectMasterPayload) => Promise<void>;
  deleteMaster: (id: number | string) => Promise<void>;
  resetSelectedMaster: () => void;
  setLoading: (loading: boolean) => void;
}

export interface ProjectsMasterStatisticsProps {
  masters: ProjectMaster[];
}
