export interface ProjectDropdownItem {
  id: number | string;
  label: string;
  value: string;
  amount?: number;
  donor_name?: string;
  unit?: string;
  available_stock?: number;
  category?: string;
  unit_price?: number;
  member_type?: string;
  user_id?: number | string | null;
  volunteer_id?: number | string | null;
}

export interface ProjectMasterOption {
  id: number | string;
  project_master_id?: string;
  master_type: "type" | "category" | "tag" | "budget_category";
  name: string;
  label?: string;
  value?: string;
  is_active?: boolean;
}

export interface ProjectDropdowns {
  volunteers: ProjectDropdownItem[];
  beneficiaries: ProjectDropdownItem[];
  programs?: ProjectProgram[];
  inventory_items: ProjectDropdownItem[];
  donations: ProjectDropdownItem[];
  types: ProjectMasterOption[];
  categories: ProjectMasterOption[];
  budget_categories: ProjectMasterOption[];
  donors: ProjectDropdownItem[];
  managers: ProjectDropdownItem[];
}

export interface ProjectDetails {
  id?: number | string;
  project_id?: string;
  project_master_id?: string;
  project_name: string;
  project_code?: string;
  project_type_id?: string;
  project_category_id?: string;
  description?: string;
  location?: string;
  district?: string;
  state?: string;
  state_id?: number;
  city_id?: number;
  address_id?: number;
  start_date?: string;
  end_date?: string;
  project_status?: "draft" | "active" | "on_hold" | "completed" | "closed";
  budget?: number | string;
  restricted_budget?: number | string;
  project_manager_id?: string;
  organization_id?: string;
}

export interface ProjectTeamMember {
  id?: number | string;
  project_volunteer_id?: string;
  volunteer_id?: string;
  member_name?: string;
  email?: string;
  mobile?: string;
  role?: string;
  assigned_date?: string;
  end_date?: string;
  hours_logged?: number | string;
  status?: "active" | "inactive" | "completed";
}

export interface ProjectBudget {
  id?: number | string;
  budget_id?: string;
  budget_category?: string;
  fiscal_year?: string;
  allocated_amount?: number | string;
  utilized_amount?: number | string;
  remarks?: string;
  fund_source_type?: string;
  fund_source_id?: number | string | null;
  fund_source_name?: string;
}

export interface ProjectExpense {
  id?: number | string;
  expense_id?: string;
  project_id?: string;
  budget_id?: string;
  budget_category?: string;
  expense_category?: string;
  expense_date?: string;
  amount?: number | string;
  fund_source?: "Project Reserved Fund" | "General Fund" | string;
  paid_to?: string;
  payment_mode?: string;
  invoice_no?: string;
  approved_by?: string;
  description?: string;
  notes?: string;
  receipt_path?: string;
  receipt_file?: string;
  created_by?: number | string;
}

export interface ProjectProgram {
  id?: number | string;
  program_id?: string;
  program_name: string;
  lead?: string;
  status?: "Open" | "Near full" | "Full - waitlist" | "Closed";
  start_date?: string;
  end_date?: string;
  capacity?: number | string;
  location?: string;
  eligibility?: string;
  description?: string;
}

export interface ProjectMilestone {
  id?: number | string;
  milestone_id?: string;
  sequence_no?: number | string;
  milestone_title?: string;
  milestone_description?: string;
  target_date?: string;
  due_date?: string;
  completion_date?: string;
  responsible_person_id?: number | string;
  responsible_person_name?: string;
  status?: "pending" | "in_progress" | "completed" | "delayed";
  priority?: "low" | "medium" | "high" | "critical";
  estimated_hours?: number | string;
  description?: string;
  remarks?: string;
}

export interface ProjectTask {
  id?: number | string;
  task_id?: string;
  assigned_to?: string;
  assignee_name?: string;
  task_title?: string;
  task_description?: string;
  category?: string;
  start_date?: string;
  due_date?: string;
  priority?: "low" | "medium" | "high";
  status?: "todo" | "in_progress" | "on_hold" | "completed" | "cancelled";
  estimated_hours?: number | string;
  actual_hours?: number | string;
  remarks?: string;
}

export interface ProjectDocument {
  id?: number | string;
  document_id?: string;
  document_name?: string;
  document_type?: string;
  file_path?: string;
  file_size?: number;
  mime_type?: string;
  is_deleted?: boolean;
  uploaded_by?: string;
  version?: string;
  remarks?: string;
  uploaded_at?: string;
}

export interface ProjectReport {
  id?: number | string;
  report_id?: string;
  report_title?: string;
  report_type?: "progress" | "financial" | "impact" | "closure" | "other";
  report_date?: string;
  reporting_period_start?: string;
  reporting_period_end?: string;
  summary?: string;
  file_path?: string;
  submitted_by?: string;
  status?: "draft" | "submitted" | "approved";
}

export interface ProjectStockIssue {
  item_id?: number | string;
  budget_id?: string;
  qty?: number | string;
  unit_cost?: number | string;
  issue_date?: string;
  issued_by?: string;
  purpose?: string;
  remarks?: string;
}

export interface ProjectBeneficiaryLink {
  id?: number | string;
  beneficiary_id?: number | string;
  beneficiary_name?: string;
  program_id?: string;
  program_activity?: string;
  enrollment_date?: string;
  assigned_worker?: string;
  village_group?: string;
  batch_cohort?: string;
  training_status?: string;
  status?: "active" | "completed" | "inactive" | "dropped";
}

export interface ProjectManagement extends ProjectDetails {
  type_name?: string;
  category_name?: string;
  manager_name?: string;
  utilized_budget?: number | string;
  state_id?: number;
  city_id?: number;
  address_id?: number;
  team?: ProjectTeamMember[];
  budgets?: ProjectBudget[];
  expenses?: ProjectExpense[];
  milestones?: ProjectMilestone[];
  tasks?: ProjectTask[];
  /** DB returns both keys; read whichever is present */
  beneficiaries?: ProjectBeneficiaryLink[];
  beneficiary_links?: ProjectBeneficiaryLink[];
  programs?: ProjectProgram[];
  documents?: ProjectDocument[];
  reports?: ProjectReport[];
}

export interface ProjectReports {
  total_team?: number;
  total_budget?: number | string;
  utilized_budget?: number | string;
  total_milestones?: number;
  completed_milestones?: number;
  total_tasks?: number;
  completed_tasks?: number;
}

export interface ProjectFundDonation {
  donation_id: number | string;
  donation_no?: string;
  donation_date?: string;
  donor_name?: string;
  project_id?: string;
  project_name?: string;
  amount?: number | string;
  utilized?: number | string;
  general_fund_used?: number | string;
  balance?: number | string;
  payment_status?: string;
}

export interface ProjectFundBalance {
  project_id?: string;
  project_name?: string;
  total_received?: number | string;
  total_spent?: number | string;
  reserved_utilized?: number | string;
  general_fund_used?: number | string;
  balance?: number | string;
}

export interface ProjectFundsData {
  summary: {
    total_received?: number | string;
    total_spent?: number | string;
    reserved_utilized?: number | string;
    general_fund_used?: number | string;
    balance?: number | string;
    funded_projects?: number | string;
  };
  balances: ProjectFundBalance[];
  donations: ProjectFundDonation[];
}

export interface ProjectFundTransaction {
  id: number | string;
  txn_date?: string;
  party_name?: string;
  reference_no?: string;
  description?: string;
  txn_type?: "IN" | "OUT" | string;
  fund_source?: string;
  payment_mode?: string;
  amount_in?: number | string;
  amount_out?: number | string;
  amount?: number | string;
  running_balance?: number | string;
  status?: string;
  created_at?: string;
  project_id?: string;
  organization_id?: number | string;
  // Backward compatibility fields
  donation_id?: number | string;
  donor_name?: string;
  donation_no?: string;
  donation_date?: string;
  utilized?: number | string;
  balance?: number | string;
  payment_status?: string;
}

export interface ProjectInventoryProjectOption {
  project_id: string;
  project_code?: string;
  project_name: string;
}

export interface ProjectInventoryTransaction {
  id: number | string;
  project_id?: string;
  project_name?: string;
  txn_type?: "IN" | "OUT" | string;
  item_kind?: string;
  item_name?: string;
  quantity?: number | string;
  unit?: string;
  unit_cost?: number | string;
  total_value?: number | string;
  donor_name?: string;
  txn_date?: string;
  reference_no?: string;
  remarks?: string;
  donation_id?: number | string;
  donation_item_id?: number | string;
}

export interface ProjectInventoryData {
  projects: ProjectInventoryProjectOption[];
  selectedProjectId: string | null;
  stockIn: ProjectInventoryTransaction[];
  stockOut: ProjectInventoryTransaction[];
  ledger?: ProjectInventoryTransaction[];
  funds: ProjectFundTransaction[];
  fundDonations?: ProjectFundDonation[];
  fundSummary: {
    total_received?: number | string;
    total_spent?: number | string;
    reserved_utilized?: number | string;
    general_fund_used?: number | string;
    balance?: number | string;
  };
}

/* ────────── Component Props Interfaces ────────── */

export interface LocationOption {
  id: number;
  name: string;
}

export interface ExpenseFormProps {
  draft: ProjectExpense;
  expenseCategoryOptions: { label: string; value: string }[];
  fileRef: React.RefObject<HTMLInputElement>;
  onFileChange: (file: File) => void;
  onChange: (patch: Partial<ProjectExpense>) => void;
  onConfirm: () => void;
  onCancel: () => void;
  label: string;
  confirmLabel?: string;
  errors?: Record<string, string>;
  rowIndex?: number;
}

export interface ProjectDetailsTabProps {
  data: ProjectDetails;
  types: ProjectMasterOption[];
  categories: ProjectMasterOption[];
  volunteers: ProjectDropdownItem[];
  managers: ProjectDropdownItem[];
  states: LocationOption[];
  cities: LocationOption[];
  errors?: Record<string, string>;
  onUpdate: (data: Partial<ProjectDetails>) => void;
  onStateChange: (stateId: number | undefined) => void;
}

export interface ProjectTeamTabProps {
  members: ProjectTeamMember[];
  volunteers: ProjectDropdownItem[];
  errors?: Record<string, string>;
  onAddMember: (data: ProjectTeamMember) => void;
  onUpdateMember: (index: number, data: ProjectTeamMember) => void;
  onDeleteMember: (index: number) => void;
}

export interface ProjectBudgetTabProps {
  budgets?: ProjectBudget[];
  expenses: ProjectExpense[];
  budgetCategories?: ProjectMasterOption[];
  expenseCategories: ProjectMasterOption[];
  donors?: ProjectDropdownItem[];
  projectId?: number | string | null;
  errors?: Record<string, string>;
  onAddBudget?: (index?: number) => void;
  onUpdateBudget?: (index: number, data: ProjectBudget) => void;
  onDeleteBudget?: (index: number) => void;
  onAddExpense: (data: ProjectExpense) => void;
  onUpdateExpense: (index: number, data: ProjectExpense) => void;
  onDeleteExpense: (index: number) => void;
  onSaveExpense?: (expense: ProjectExpense) => Promise<boolean>;
}

export interface DocumentsTabProps {
  documents: ProjectDocument[];
  onAdd: (data: ProjectDocument) => void;
  onUpdate: (index: number, data: ProjectDocument) => void;
  onDelete: (index: number) => void;
}

export interface MilestonesTabProps {
  milestones: ProjectMilestone[];
  users: ProjectDropdownItem[];
  errors?: Record<string, string>;
  onAdd: (data: ProjectMilestone) => void;
  onUpdate: (index: number, data: ProjectMilestone) => void;
  onDelete: (index: number) => void;
}

export interface BeneficiaryTabProps {
  beneficiaries: ProjectBeneficiaryLink[];
  beneficiaryOptions: ProjectDropdownItem[];
  volunteers: ProjectDropdownItem[];
  onAdd: (initialData?: ProjectBeneficiaryLink) => void;
  onUpdate: (index: number, data: ProjectBeneficiaryLink) => void;
  onDelete: (index: number) => void;
}

export interface TasksTabProps {
  tasks: ProjectTask[];
  team: ProjectTeamMember[];
  onAdd: () => void;
  onUpdate: (index: number, data: ProjectTask) => void;
  onDelete: (index: number) => void;
}

export interface ReportsTabProps {
  project: ProjectManagement;
}

export type ReportType = "financial" | "progress" | "stock" | "full" | "";

export interface GenerateReportPayload {
  project_id: string;
  report_type: ReportType;
  period_start?: string;
  period_end?: string;
  remarks?: string;
  funding_type?: string;
}

export type ValidationResult = {
  isValid: boolean;
  errors: Record<string, string>;
};

export interface ProjectsTableProps {
  projects: ProjectManagement[];
  onDelete: (id: number | string) => void;
}

export interface ProjectStatsCardsProps {
  projects: ProjectManagement[];
  summary?: {
    total: number;
    active: number;
    completed: number;
    totalBudget: number;
  };
}

/* ────────── Shared UI Prop Interfaces ────────── */

export interface TabItem {
  id: number;
  label: string;
  icon: string;
}

export interface FieldProps {
  label: string;
  value?: string | number | null;
  type?: string;
  required?: boolean;
  placeholder?: string;
  min?: string;
  max?: string;
  error?: string;
  onChange: (value: string) => void;
}

export interface SelectFieldProps {
  label: string;
  value?: string | number | null;
  required?: boolean;
  options: { label: string; value: string | number }[];
  placeholder?: string;
  error?: string;
  onChange: (value: string) => void;
}

export interface ExecutionStatsCardsProps {
  projects: ProjectManagement[];
}

export interface ExecutionTabBarProps {
  tabs: TabItem[];
  currentTab: number;
  savedTabs: Set<number>;
  onTabChange: (id: number) => void;
}

export interface ExecutionTabContentProps {
  currentTab: number;
  project: ProjectManagement;
  milestones: ProjectMilestone[];
  tasks: ProjectTask[];
  documents: ProjectDocument[];
  stockIssue: ProjectStockIssue;
  stockOptions: { label: string; value: string }[];
  budgetOptions: { label: string; value: string }[];
  projectStockOut: import("./stockInterface").StockOut[];
  selectedStockItem:
    | { name?: string; unit?: string; current_stock?: number | string }
    | undefined;
  isSaving: boolean;
  onSetMilestones: (milestones: ProjectMilestone[]) => void;
  onSetTasks: (tasks: ProjectTask[]) => void;
  onSetDocuments: (documents: ProjectDocument[]) => void;
  onChangeStockIssue: (patch: Partial<ProjectStockIssue>) => void;
  onIssueStock: () => void;
  onDeleteStockIssue: (id: number | string) => void;
  onSave: () => void;
}

export interface ProjectExecutionIssueStockTabProps {
  stockIssue: ProjectStockIssue;
  stockOptions: { label: string; value: string }[];
  budgetOptions: { label: string; value: string }[];
  projectStockOut: import("./stockInterface").StockOut[];
  selectedStockItem:
    | { name?: string; unit?: string; current_stock?: number | string }
    | undefined;
  isSaving: boolean;
  onChangeStockIssue: (patch: Partial<ProjectStockIssue>) => void;
  onIssueStock: () => void;
  onDeleteStockIssue: (id: number | string) => void;
}

export interface ProjectExecutionCardProps {
  project: ProjectManagement;
}

export interface ProjectSummaryHeaderProps {
  project: ProjectManagement;
}

export interface ViewDocumentsTabProps {
  documents: ProjectDocument[];
}

export interface ViewHeroProps {
  project: ProjectManagement;
  pid: number | string | undefined;
}

export interface ViewMilestonesTabProps {
  milestones: ProjectMilestone[];
}

export interface ViewOverviewTabProps {
  budgets: ProjectBudget[];
  milestones: { status?: string }[];
  tasks: { status?: string }[];
  documents: unknown[];
  stockOut: import("./stockInterface").StockOut[];
}

export interface ViewProgressRingsProps {
  milestonePct: number;
  completedMilestones: number;
  totalMilestones: number;
  taskPct: number;
  completedTasks: number;
  totalTasks: number;
  budgetPct: number;
  totalUtilized: number;
  teamCount: number;
}

export interface ViewStockUsedTabProps {
  stockOut: import("./stockInterface").StockOut[];
  totalStockValue: number;
}

export interface ViewTabBarProps {
  tabs: TabItem[];
  currentTab: number;
  tabCounts: Record<number, number>;
  onTabChange: (id: number) => void;
}

export interface ViewTabContentProps {
  currentTab: number;
  budgets: ProjectBudget[];
  milestones: ProjectMilestone[];
  tasks: ProjectTask[];
  documents: ProjectDocument[];
  stockOut: import("./stockInterface").StockOut[];
  totalStockValue: number;
}

export interface ViewTasksTabProps {
  tasks: ProjectTask[];
}

export type IssueType = "stock" | "asset";

export interface ProjectIssueForm {
  issueType: IssueType;
  item_id: string;
  qty: string;
  unit_cost: string;
  issue_date: string;
  issued_by: string;
  remarks: string;
}

export interface ProjectIssueStockTabProps {
  projectId: string | number | null;
}

export interface IssuedItem {
  id?: number | string;
  type: IssueType;
  source?: "reserved" | "general";
  inventory_transaction_id?: number | string;
  donation_item_id?: number | string;
  item_kind?: string;
  item_id: number | string;
  item_name: string;
  qty: number | string;
  unit?: string;
  unit_cost: number | string;
  issue_date: string;
  issued_by?: string;
  purpose?: string;
  remarks?: string;
  available_qty?: number;
}

export interface NewProjectIssueStockTabProps {
  projectId?: number | string | null;
  projectUuid?: string | null;
}

export interface MilestoneFormProps {
  draft: ProjectMilestone;
  users: { id: number | string; label: string }[];
  onChange: (patch: Partial<ProjectMilestone>) => void;
  onConfirm: () => void;
  onCancel: () => void;
  label: string;
  confirmLabel?: string;
  errors?: Record<string, string>;
  rowIndex?: number;
}

export interface DocumentFormProps {
  draft: ProjectDocument;
  index: number;
  onChange: (patch: Partial<ProjectDocument>) => void;
  onConfirm: () => void;
  onCancel: () => void;
  label: string;
  confirmLabel?: string;
}

export interface MemberFormProps {
  draft: ProjectTeamMember;
  volunteerOptions: { label: string; value: string }[];
  onChange: (patch: Partial<ProjectTeamMember>) => void;
  onConfirm: () => void;
  onCancel: () => void;
  label: string;
  confirmLabel?: string;
  errors?: Record<string, string>;
  rowIndex?: number;
}

export interface BeneficiaryFormProps {
  draft: ProjectBeneficiaryLink;
  mergedBeneficiaryOptions: { label: string; value: string }[];
  beneficiaryOptions: { id: number | string; label: string }[];
  fetchedBeneficiaries: { label: string; value: string }[];
  mergedBenefMap: Map<string, { label: string; value: string }>;
  volunteerOptions: { label: string; value: string }[];
  volunteers: { id: number | string; label: string }[];
  onChange: (patch: Partial<ProjectBeneficiaryLink>) => void;
  onConfirm: () => void;
  onCancel: () => void;
  label: string;
  confirmLabel?: string;
}

export interface ProjectManagementStore {
  projects: ProjectManagement[];
  projectsPaginated: ProjectManagement[];
  projectsTotal: number;
  projectsSummary: {
    total: number;
    active: number;
    completed: number;
    totalBudget: number;
  };
  selectedProject: ProjectManagement | null;
  dropdowns: ProjectDropdowns;
  reports: ProjectReports;
  loading: boolean;
  dropdownsLoading: boolean;
  error: string | null;
  projectFunds: ProjectFundsData | null;
  projectInventory: ProjectInventoryData | null;
  getAllProjects: () => Promise<void>;
  fetchProjectsPaginated: (
    page: number,
    limit: number,
    search?: string,
    status?: string,
  ) => Promise<void>;
  getProjectById: (id: number | string) => Promise<ProjectManagement | null>;
  deleteProject: (id: number | string) => Promise<boolean>;
  saveTab: (
    tabIndex: number,
    projectId: number | string | null,
    data: any,
  ) => Promise<{
    projectId: number | string | null;
    validationErrors?: Record<string, string>;
  } | null>;
  fetchAllDropdowns: () => Promise<void>;
  fetchReports: (id: number | string) => Promise<void>;
  fetchProjectFunds: () => Promise<ProjectFundsData | null>;
  fetchProjectInventory: (
    projectId?: string | null,
  ) => Promise<ProjectInventoryData | null>;
  resetSelectedProject: () => void;
  addExpense: (data: ProjectExpense) => Promise<ProjectExpense | null>;
  getExpenses: (projectId: number | string) => Promise<ProjectExpense[]>;
  getProjectStockOut: (
    projectId: string,
  ) => Promise<import("./stockInterface").StockOut[]>;
  getProjectAssetOut: (
    projectId: string,
  ) => Promise<import("./stockInterface").StockOut[]>;
  issueProjectAsset: (
    data: ProjectAssetIssuePayload,
  ) => Promise<{ id: number | string } | null>;
  deleteProjectAssetOut: (id: number | string) => Promise<boolean>;
  updateProjectAssetOut: (
    id: number | string,
    data: {
      unit_cost?: number | string;
      issue_date?: string;
      issued_by?: string;
      remarks?: string;
    },
  ) => Promise<boolean>;
  generateReport: (payload: GenerateReportPayload) => Promise<{
    html: string;
    report_title: string;
    report_type: string;
  } | null>;
}

export interface ProjectAssetIssuePayload {
  item_id: number | string;
  qty: number | string;
  project_id: string;
  budget_id?: string;
  issue_date?: string;
  issued_to?: string;
  remarks?: string;
  unit_cost?: number | string;
}
