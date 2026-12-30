export interface BeneficiaryTracking {
  id: string;
  beneficiary_id?: number | string;
  beneficiary_code: string;
  first_name: string;
  middle_name: string;
  last_name: string;
  mobile_no: string;
  village: string;
  total_distributions: number;
  last_distribution_date: string;
}

export interface BeneficiaryTrackingStore {
  trackingList: BeneficiaryTracking[];
  loading: boolean;
  error: string | null;
  getTrackingList: () => Promise<void>;
  createTrackingRecord: (data: any) => Promise<any>;
  deleteTrackingRecord: (id: number | string) => Promise<any>;
  deleteTrackingByBeneficiary: (beneficiaryId: number | string) => Promise<any>;
  getTrackingById: (id: number | string) => Promise<any>;
  getBeneficiaryTrackingHistory: (
    beneficiaryId: number | string,
  ) => Promise<any>;
  updateTrackingRecord: (data: any) => Promise<any>;
}
export type BeneficiaryTrackingFormState = {
  beneficiarySearch?: string;
  selectedCategory?: number | null;
  selectedItem?: number | null;
  quantity?: number | string | "";
  unit?: string;
  distributionDate?: string;
  remarks?: string;
  source?: string;
  stockEntryType?: string;
};
