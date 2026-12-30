export interface ProjectManagementPayload {
  id?: number | string | null;
  project_code?: string;
  project_name?: string;
  project_type?: string;
  program_start_date?: string;
  project_end_date?: string;
  state?: string;
  district?: string;
  taluka?: string;
  village_area?: string;
  budget?: number | string;
  funding_source?: string;
  donation_id?: number | string;
  project_objective?: string;
  description?: string;
  project_status?: string;
  project_manager?: string;
  team?: unknown[];
  budgets?: unknown[];
  expenses?: unknown[];
  milestones?: unknown[];
  tasks?: unknown[];
  beneficiaries?: unknown[];
  inventory_usage?: unknown[];
  documents?: unknown[];
}

export interface ProjectSaveTabPayload {
  tabIndex: number;
  projectId?: number | string | null;
  data: unknown;
}

export interface ReportData {
  project_id: string;
  report_type: "financial" | "progress" | "stock" | "full";
  period_start?: string;
  period_end?: string;
  remarks?: string;
  funding_type?: string;
}

export interface ValidationError {
  field: string;
  message: string;
}
