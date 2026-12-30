export interface Donation {
  id?: number;
  branch_id?: number | string;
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
  is_80g_applicable?: string;
  is_fcra_donation?: string;
  amount?: number;
  transaction_ref?: string;
  purpose?: string;
  financial_year?: string;
  project_linked?: string;
  is_project_specific?: boolean;
  restricted_project_id?: string;
  restricted_project_name?: string;
  currency?: string;
  cheque_number?: string;
  cheque_date?: string;
  bank_name?: string;
  account_holder_name?: string;
  account_number?: string;
  ifsc_code?: string;
  branch_name?: string;
  upi_id?: string;
  gateway_name?: string;
  reference_number?: string;
  payment_date?: string;
  clearance_status?: string;
  recorded_by?: string;
  tax_exemption_ref?: string;
  notes?: string;
  anonymous_donor?: string;
  donation_id?: number | string;
  status?: string;

  /* ── Nested JSON tabs ── */
  donor_profile?: {
    donor_id?: string;
    donor_type?: string;
    donor_category?: string;
    alias_name?: string;
    communication_preference?: string;
    industry_sector?: string;
    preferred_cause?: string;
    relationship_manager?: string;
    donor_since?: string;
    anonymous_donor?: string;
    status?: string;
    tags?: string;
    internal_notes?: string;
  };

  contact_kyc?: {
    email?: string;
    mobile?: string;
    alternate_mobile?: string;
    website?: string;
    address?: string;
    city_id?: number | string;
    city?: string;
    state_id?: number | string;
    state?: string;
    country?: string;
    pincode?: string;
    pan_number?: string;
    gst_number?: string;
    tan_number?: string;
    cin_number?: string;
    fcra_registration_no?: string;
    kyc_status?: string;
  };

  bank_details?: {
    bank_name?: string;
    branch_name?: string;
    account_holder_name?: string;
    account_number?: string;
    ifsc_code?: string;
    account_type?: string;
    upi_id?: string;
    upi_type?: string;
    primary_account?: boolean;
    bank_accounts?: {
      account_holder_name?: string;
      bank_name?: string;
      branch?: string;
      branch_name?: string;
      account_number?: string;
      ifsc_code?: string;
      account_type?: string;
      upi_id?: string;
      upi_type?: string;
      primary?: boolean;
    }[];
  };

  documents?: {
    document_type?: string;
    file_name?: string;
    file_url?: string;
    file?: File;
    remarks?: string;
    upload_date?: string;
  }[];

  csr_details?: {
    csr_registration_number?: string;
    csr_committee_contact?: string;
    csr_committee_email?: string;
    csr_committee_email2?: string;
    annual_csr_obligation?: string;
    financial_year?: string;
    csr_budget_allocation?: string;
    schedule_vii_category?: string;
    last_csr_report_received_date?: string;
    next_csr_report_due_date?: string;
    impact_assessment_required?: string;
    csr_remarks?: string;
  };

  mou_details?: {
    mou_reference_number?: string;
    mou_signed?: boolean;
    mou_date?: string;
    mou_valid_till?: string;
    reporting_frequency?: string;
    next_report_due_date?: string;
    mou_focus_areas?: string;
    mou_file?: string;
  };

  donations?: {
    donation_number?: string;
    donation_date?: string;
    donation_type?: string;
    donation_category?: string;
    payment_method?: string;
    amount?: number;
    whatsapp_applicable?: string;
    status?: string;
    received_via?: string;
    purpose?: string;
    financial_year?: string;
    is_project_specific?: boolean;
    restricted_project_id?: string;
    restricted_project_name?: string;
    project_linked?: string;
  }[];

  pledges?: {
    pledge_number?: string;
    pledge_title?: string;
    pledge_amount?: number;
    frequency?: string;
    start_date?: string;
    end_date?: string;
    conditions?: string;
    status?: string;
    installments?: {
      installment_no?: number;
      due_date?: string;
      amount?: number;
      paid_amount?: number;
      status?: string;
      linked_donation?: string;
    }[];
  }[];

  communications?: {
    date?: string;
    type?: string;
    subject?: string;
    description?: string;
    priority?: string;
    next_follow_up?: string;
    status?: string;
  }[];

  donation_items?: {
    donation_category?: string;
    item_name?: string;
    quantity?: number;
    unit?: string;
    estimated_value?: number;
    remarks?: string;
  }[];

  payment_transactions?: {
    donation_no?: string;
    receipt_no?: string;
    payment_method?: string;
    transaction_date?: string;
    amount?: number;
    payment_status?: string;
    transaction_ref?: string;
    cheque_number?: string;
    cheque_date?: string;
    bank_name?: string;
    account_holder_name?: string;
    account_number?: string;
    ifsc_code?: string;
    branch_name?: string;
    upi_id?: string;
    gateway_name?: string;
    reference_number?: string;
    payment_date?: string;
    clearance_status?: string;
    remarks?: string;
  }[];

  receipts?: {
    donation_no?: string;
    invoice_number?: string;
    receipt_number?: string;
    receipt_date?: string;
    amount?: number;
    receipt_for_csr?: boolean;
    notes?: string;
    receipt_pdf?: string;
  }[];
}

export type DonationPayload = Omit<Donation, "id"> & { id?: number | string };

export interface DropdownItem {
  id: number;
  label: string;
  value: string;
}

export interface DonationDropdowns {
  donation_type: DropdownItem[];
  source_acquisition: DropdownItem[];
  preferred_cause: DropdownItem[];
  donation_category: DropdownItem[];
  industry_sector: DropdownItem[];
  communication_preference: DropdownItem[];
  payment_mode: DropdownItem[];
  payment_status: DropdownItem[];
}

export interface DonationStore {
  donations: Donation[];
  donationsTotal: number;
  donationStats: Record<string, number> | null;
  donors: any[];
  donorsTotal: number;
  donorStats: Record<string, number> | null;
  donorNames: string[];
  selectedDonation: Donation | null;
  dropdowns: DonationDropdowns;
  loading: boolean;
  dropdownsLoading: boolean;
  error: string | null;
  getAllDonations: () => Promise<void>;
  fetchDonationsPaginated: (params: any) => Promise<void>;
  getDonationById: (id: number | string) => Promise<void>;
  addDonation: (data: DonationPayload) => Promise<number | null>;
  updateDonation: (data: DonationPayload) => Promise<number | null>;
  deleteDonation: (id: number | string) => Promise<void>;
  getAllDonors: () => Promise<void>;
  fetchDonorsPaginated: (params: any) => Promise<void>;
  fetchDonorNames: () => Promise<void>;
  getDonorById: (id: number | string) => Promise<void>;
  deleteDonor: (id: number | string) => Promise<void>;
  saveTab: (
    tabIndex: number,
    donorId: number | string | null,
    donationId: number | string | null,
    data: any,
  ) => Promise<{
    donorId: number | string | null;
    donationId: number | string | null;
  } | null>;
  getNextDonorCode: () => Promise<string>;
  fetchAllDropdowns: () => Promise<void>;
  resetSelectedDonation: () => void;
}

export interface DonationPrimarySnapshot {
  receipt_no: string;
  donation_date: string;
  donation_type: string;
  donation_category: string;
  payment_mode: string;
  amount?: number;
  payment_status: string;
  transaction_ref: string;
  purpose: string;
  financial_year: string;
  is_project_specific?: boolean;
  restricted_project_id?: string;
  restricted_project_name?: string;
  project_linked?: string;
  is_80g_applicable: string;
  is_fcra_donation: string;
  notes: string;
}

export interface DonationPaymentRow {
  donation_no: string;
  payment_method: string;
  transaction_date: string;
  payment_date: string;
  amount?: number;
  payment_status: string;
  transaction_ref: string;
  cheque_number: string;
  cheque_date: string;
  bank_name: string;
  account_holder_name: string;
  account_number: string;
  ifsc_code: string;
  branch_name: string;
  upi_id: string;
  gateway_name: string;
  reference_number: string;
  clearance_status: string;
  remarks: string;
}

export interface DonationReceiptRow {
  donation_no: string;
  receipt_number: string;
  receipt_date: string;
  amount: number | string;
  receipt_for_csr: boolean;
  notes: string;
  receipt_pdf: string;
  section_80g_ref: string;
}

export interface donationsDetailsItems {
  id: string;
  requested_by: { name: string; image: string };
  subject: string;
  assignee: string;
  priority: string;
  status: string;
  created_date: string;
  due_date: string;
}

export interface donationsStatistic {
  count: number;
  icon: string;
  variant: string;
  status: string;
}

export interface DonationRowConfig {
  editingDonationIndex: number | null;
  formData: Donation;
  setFormData: (fn: (prev: Donation) => Donation) => void;
  setEditingDonationIndex: (idx: number | null) => void;
  setErrors: (
    fn: (prev: Record<string, string>) => Record<string, string>,
  ) => void;
  clearFormDonationFields: (data: Donation) => Donation;
  buildCurrentPaymentRowFn: () => any;
}

export type Props = Record<string, any> & {
  formData: Donation;
  setFormData: React.Dispatch<React.SetStateAction<Donation>>;
  setBankDraft: React.Dispatch<React.SetStateAction<any>>;
  setDocumentDraft: React.Dispatch<React.SetStateAction<any>>;
  setEditingBankIndex: React.Dispatch<React.SetStateAction<number | null>>;
  setEditingDocumentIndex: React.Dispatch<React.SetStateAction<number | null>>;
  setErrors: React.Dispatch<React.SetStateAction<Record<string, string>>>;
};

export type DonationFormProps = Record<string, any> & {
  formData: Donation;
  setFormData: React.Dispatch<React.SetStateAction<Donation>>;
};

export type DonationRecptProps = Record<string, any> & {
  formData: Donation;
  setFormData: React.Dispatch<React.SetStateAction<Donation>>;
};

export interface InKindItemModalProps {
  showItemsModal: boolean;
  setShowItemsModal: (v: boolean) => void;
  selectedItemsMap: Record<string, any>;
  setSelectedItemsMap: React.Dispatch<React.SetStateAction<any>>;
  itemsFilter: string;
  setItemsFilter: (v: string) => void;
  filteredInKindItems: any[];
  consumableItems: any[];
  nonConsumableItems: any[];
  donationMasterHierarchy: any;
  masterName: (item: any) => string;
  addRow: (key: string, row: any) => void;
  addedItems: any[];
  setFormData: React.Dispatch<React.SetStateAction<any>>;
}
