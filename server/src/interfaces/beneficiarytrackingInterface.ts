export interface BeneficiaryTracking {
  tracking_id?: number;
  uuid?: string;
  beneficiary_id: number | string;
  benefit_category_id: number;
  benefit_item_id: number;
  quantity: number;
  distribution_date: string;
  distributed_by?: number | string | null;
  reference_no?: string;
  remarks?: string;
  status?: string;
  created_date?: string;
  updated_date?: string;
  unit?: string;
  source?: string;
}

export interface TrackingReportFilter {
  from_date?: string;
  to_date?: string;
  beneficiary_id?: number;
  category_id?: number;
  item_id?: number;
}
