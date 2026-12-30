export interface Donation {
  id?: number;
  receipt_no?: string;
  donation_date?: string;
  donor_name?: string;
  organization?: string;
  donation_type?: string;
  source_acquisition?: string;
  preferred_cause?: string;
  donation_category?: string;
  industry_sector?: string;
  payment_mode?: string;
  payment_status?: string;
  amount?: number;
  transaction_ref?: string;
  donor_profile?: Record<string, unknown>;
  contact_kyc?: Record<string, unknown>;
  bank_details?: Record<string, unknown>;
  documents?: unknown[];
  csr_details?: Record<string, unknown>;
  mou_details?: Record<string, unknown>;
  donations?: unknown[];
  pledges?: unknown[];
  communications?: unknown[];
  donation_items?: unknown[];
  payment_transactions?: unknown[];
  receipts?: unknown[];
  created_at?: string;
  updated_at?: string;
}

export type DonationPayload = Omit<Donation, "id"> & { id?: number | string };

export interface DonationStore {
  donations: Donation[];
  selectedDonation: Donation | null;
  loading: boolean;
  error: string | null;
  getAllDonations: () => Promise<void>;
  getDonationById: (id: number | string) => Promise<void>;
  addDonation: (data: DonationPayload) => Promise<number | null>;
  updateDonation: (data: DonationPayload) => Promise<number | null>;
  deleteDonation: (id: number | string) => Promise<void>;
  resetSelectedDonation: () => void;
}
