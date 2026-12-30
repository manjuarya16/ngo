export interface VolunteerMaster {
  id: number;
  volunteer_master_id: string;
  master_type: string;
  name: string;
  is_active: boolean;
  created_by?: string;
  created_at?: string;
  updated_at?: string;
}

export interface VolunteerMasterPayload {
  id?: number | string;
  master_type: string;
  name: string;
  is_active?: boolean;
}

export interface VolunteerMasterStore {
  volunteerMasters: VolunteerMaster[];
  isDrawerOpen: boolean;
  editingMaster: VolunteerMaster | null;
  selectedMasterType: string;
  setDrawerOpen: (open: boolean, master?: VolunteerMaster | null) => void;
  setSelectedMasterType: (type: string) => void;
  fetchAllVolunteerMaster: () => Promise<void>;
  addVolunteerMaster: (data: VolunteerMasterPayload) => Promise<void>;
  updateVolunteerMaster: (data: VolunteerMasterPayload) => Promise<void>;
  deleteVolunteerMaster: (id: number | string) => Promise<void>;
}
