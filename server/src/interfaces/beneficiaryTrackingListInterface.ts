export interface BeneficiaryTrackingListItem {
  id: number;
  beneficiary_id?: number | string;
  beneficiary_code: string;
  first_name: string;
  middle_name?: string;
  last_name: string;
  mobile_no?: string;
  village?: string;
  category?: string;
  total_distributions: number;
  last_distribution_date?: string;
}
