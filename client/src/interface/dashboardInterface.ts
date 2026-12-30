import type { ReactNode } from "react";

export interface DashboardData {
  site_funds?: { all_time_received: number; all_time_spent: number; fy_received: number; balance: number };
  beneficiaries: { total: number; active: number; inactive: number; pending: number };
  donors: { total: number; active: number; csr_corporate?: number; individual?: number };
  donations: {
    total: number;
    amount: number;
    month_amount?: number;
    donors: number;
    avg_amount?: number;
    success?: number;
    processing?: number;
    pending?: number;
  };
  expenses?: { total: number; month_amount: number };
  branches: { total: number; active: number; inactive?: number };
  departments: { total: number; active: number };
  stock: {
    total_items: number;
    total_stock: number;
    low_stock_items: number;
    inactive_items: number;
    fixed_assets_count?: number;
    fixed_assets_qty?: number;
  };
  assets?: { total_items: number; total_qty: number };
  volunteers?: { total: number; active: number };
  volunteer_tasks: { total: number; assigned: number; in_progress?: number; completed: number; high: number; overdue: number };
  attendance?: { total_records: number; today_present: number };
  salaries?: { total_disbursed: number; total_records: number; paid_count: number };
  projects: {
    total: number;
    active: number;
    completed: number;
    draft?: number;
    on_hold?: number;
    closed?: number;
    budget_total: number;
  };
  alerts?: Array<{ type: string; severity: number; message: string }>;
}

export interface DashboardProjectStatusItem {
  label: string;
  value: number;
  color: string;
}

export interface DashboardSectionHeaderProps {
  eyebrow: string;
  title: string;
  description?: string;
  action?: ReactNode;
}

export interface DashboardPillProps {
  children: ReactNode;
  variant?: string;
}

export interface DashboardSkeletonProps {
  className?: string;
}

export interface DashboardErrorStateProps {
  title: string;
  error: string | null;
}

export interface DashboardEmptyStateProps {
  title: string;
  description: string;
}

export interface DashboardStatTileProps {
  label: string;
  value: string;
  tone?: string;
  meta?: ReactNode;
}

export interface DashboardMiniStatProps {
  label: string;
  value: string;
  icon?: ReactNode;
}

export interface DashboardSparkCardProps {
  label: string;
  value: string;
  sub: string;
  color: string;
  sparkData: number[];
  loading?: boolean;
  error?: string | null;
}

export interface DashboardCtx {
  data: DashboardData | null;
  loading: boolean;
  error: string | null;
  getDashboardSummary: () => Promise<void>;
}

export interface DonationsDashboardKpi {
  total_raised: number | string;
  total_donations: number | string;
  total_donors: number | string;
  avg_donation: number | string;
  eligible_80g: number | string;
  total_80g_base: number | string;
  payment_txns: number | string;
  kyc_pending: number | string;
}

export interface DonationsDashboardItem {
  label: string;
  count: number;
  amount: number;
}

export interface DonationsDashboardMonthItem {
  month: string;
  count: number;
  amount: number;
}

export interface DonationsDashboardInKindItem {
  label: string;
  quantity: number;
  stock_quantity?: number;
}

export interface DonationsDashboardInKindTypeItem {
  label: string;
  quantity: number;
  count: number;
}

export interface DonationsDashboardTopDonor {
  donor_id?: number | string;
  donor_name: string;
  donor_type?: string | null;
  status?: string | null;
  kyc_status?: string | null;
  total: number;
  donation_count?: number;
  duplicate_suspected?: boolean;
}

export interface DonationsDashboardRecentDonation {
  id?: number | string;
  receipt_no?: string | null;
  donor_name: string;
  donation_type?: string | null;
  donation_date?: string | null;
  amount?: number | string | null;
  payment_status?: string | null;
  payment_mode?: string | null;
  transaction_ref?: string | null;
  is_80g_applicable?: boolean | string | null;
}

export interface DonationsDashboardPaymentTransaction {
  transaction_ref?: string | null;
  donor_name: string;
  amount: number;
  payment_mode?: string | null;
  payment_status?: string | null;
  transaction_date?: string | null;
}

export interface DonationsDashboardData {
  kpi: DonationsDashboardKpi;
  by_status: DonationsDashboardItem[];
  by_type: DonationsDashboardItem[];
  by_preferred_cause: DonationsDashboardItem[];
  by_inkind_item: DonationsDashboardInKindItem[];
  by_inkind_type: DonationsDashboardInKindTypeItem[];
  by_month: DonationsDashboardMonthItem[];
  by_source: DonationsDashboardItem[];
  top_donors: DonationsDashboardTopDonor[];
  donor_register: DonationsDashboardTopDonor[];
  recent_donations: DonationsDashboardRecentDonation[];
  payment_reconciliation: DonationsDashboardPaymentTransaction[];
}

export interface DonationsDashboardStore {
  data: DonationsDashboardData | null;
  loading: boolean;
  error: string | null;
  getDonationsDashboard: () => Promise<void>;
}

export interface ProjectsDashboardKpi {
  total_projects: number | string;
  active_projects: number | string;
  completed_projects: number | string;
  total_sanctioned: number | string;
  budget_allocated: number | string;
  budget_utilized: number | string;
  budget_lines: number | string;
  expense_total: number | string;
  expense_entries: number | string;
  total_programs: number | string;
  team_members: number | string;
  total_milestones: number | string;
  completed_milestones: number | string;
  in_progress_milestones: number | string;
  pending_milestones: number | string;
  milestone_success_rate: number | string;
  total_tasks: number | string;
  completed_tasks: number | string;
  overdue_tasks: number | string;
}

export interface ProjectsDashboardItem {
  label: string;
  count: number;
  amount?: number | string;
}

export interface ProjectsDashboardBudgetProject {
  project_id: string;
  project_name: string;
  project_code?: string | null;
  sanctioned_budget: number | string;
  allocated: number | string;
  utilized: number | string;
  expenses: number | string;
  budget_lines: number;
}

export interface ProjectsDashboardBudgetCategory {
  label: string;
  allocated: number | string;
  utilized: number | string;
  expenses: number | string;
  count: number;
}

export interface ProjectsDashboardMonthItem {
  month: string;
  count: number;
  amount: number | string;
}

export interface ProjectsDashboardRegisterItem {
  id: number | string;
  project_id: string;
  project_name: string;
  project_code?: string | null;
  type_name?: string | null;
  category_name?: string | null;
  manager_name?: string | null;
  location?: string | null;
  district?: string | null;
  state?: string | null;
  project_status?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  budget?: number | string | null;
}

export interface ProjectsDashboardProgram {
  program_id: string;
  program_name: string;
  project_id: string;
  project_name?: string | null;
  lead?: string | null;
  status?: string | null;
  capacity?: number | string | null;
  start_date?: string | null;
  end_date?: string | null;
  location?: string | null;
}

export interface ProjectsDashboardExpense {
  expense_id: string;
  project_id: string;
  project_name?: string | null;
  budget_category?: string | null;
  expense_category?: string | null;
  expense_date?: string | null;
  amount: number | string;
  payment_mode?: string | null;
  paid_to?: string | null;
  invoice_no?: string | null;
}

export interface ProjectsDashboardData {
  kpi: ProjectsDashboardKpi;
  by_status: ProjectsDashboardItem[];
  by_type: ProjectsDashboardItem[];
  by_category: ProjectsDashboardItem[];
  budget_by_project: ProjectsDashboardBudgetProject[];
  budget_by_category: ProjectsDashboardBudgetCategory[];
  expense_by_month: ProjectsDashboardMonthItem[];
  milestone_status: ProjectsDashboardItem[];
  task_status: ProjectsDashboardItem[];
  project_register: ProjectsDashboardRegisterItem[];
  active_programs: ProjectsDashboardProgram[];
  recent_expenses: ProjectsDashboardExpense[];
}

export interface ProjectsDashboardStore {
  data: ProjectsDashboardData | null;
  loading: boolean;
  error: string | null;
  getProjectsDashboard: () => Promise<void>;
}

// Assets Dashboard Interfaces
export interface AssetsDashboardKpi {
  total_items: number;
  active_items: number;
  inactive_items: number;
  total_qty: number;
  total_locations: number;
  total_categories: number;
  total_asset_value: number;
}

export interface AssetsDashboardItem {
  label: string;
  count: number;
  amount: number;
}

export interface AssetsDashboardRecentItem {
  id: number | string;
  code: string;
  name: string;
  category_name?: string | null;
  current_qty: number | string;
  unit?: string | null;
  location?: string | null;
  condition?: string | null;
  status?: string | null;
  created_at?: string | null;
}

export interface AssetsDashboardRecentMovement {
  txn_id: number | string;
  item_name: string;
  item_code: string;
  txn_type: string;
  qty: number | string;
  balance_after: number | string;
  remarks?: string | null;
  txn_datetime?: string | null;
}

export interface AssetsDashboardMonthItem {
  month: string;
  in_qty: number | string;
  out_qty: number | string;
}

export interface AssetsDashboardTopAsset {
  asset_name: string;
  in_qty: number | string;
  out_qty: number | string;
}

export interface AssetsDashboardData {
  kpi: AssetsDashboardKpi;
  by_category: AssetsDashboardItem[];
  by_status: AssetsDashboardItem[];
  by_condition: AssetsDashboardItem[];
  top_assets_movement: AssetsDashboardTopAsset[];
  recent_items: AssetsDashboardRecentItem[];
  recent_movements: AssetsDashboardRecentMovement[];
  movement_by_month: AssetsDashboardMonthItem[];
}

export interface AssetsDashboardStore {
  data: AssetsDashboardData | null;
  loading: boolean;
  error: string | null;
  getAssetsDashboard: () => Promise<void>;
}
