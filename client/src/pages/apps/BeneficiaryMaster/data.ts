export interface BeneficiaryMasterItem {
  id: number;
  parent_id: number | null;
  type_name: string;
  code?: string;
  sort_order?: number;
  description: string;
  status: string;
  created_at?: string;
  updated_at?: string;
}

export interface BeneficiaryMasterStatistic {
  count: number;
  icon: string;
  variant: string;
  status: string;
}

// Mock data for statistics
const beneficiaryMasterStatistics: BeneficiaryMasterStatistic[] = [
  {
    count: 125,
    icon: "mgc_database_line",
    variant: "bg-blue-100",
    status: "Total Masters",
  },
  {
    count: 982,
    icon: "mgc_check_circle_line",
    variant: "bg-green-100",
    status: "Active Values",
  },
  {
    count: 48,
    icon: "mgc_alert_circle_line",
    variant: "bg-yellow-100",
    status: "Inactive Values",
  },
  {
    count: 12,
    icon: "mgc_folder_line",
    variant: "bg-purple-100",
    status: "Total Types",
  },
];

export { beneficiaryMasterStatistics };
