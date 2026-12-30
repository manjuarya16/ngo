import type { Donation } from "@/interface/donationInterface";

export const TABS = [
  { id: 0, label: "Donor Profile", icon: "mgc_user_line" },
  { id: 1, label: "Contact & Compliance", icon: "mgc_contacts_line" },
  { id: 2, label: "Bank & Financial Details", icon: "mgc_bank_line" },
  { id: 3, label: "Documents", icon: "mgc_file_line" },
  { id: 4, label: "CSR Details", icon: "mgc_building_1_line" },
];

export const COMM_PREFS = [
  { label: "Email", value: "Email" },
  { label: "Phone", value: "Phone" },
  { label: "WhatsApp", value: "WhatsApp" },
  { label: "Post", value: "Post" },
];

export const ACCOUNT_TYPES = [
  { label: "Savings Account", value: "Savings" },
  { label: "Current Account", value: "Current" },
  { label: "Overdraft (OD)", value: "OD" },
];

export const STATUSES_GENERAL = [
  { label: "Active", value: "Active" },
  { label: "Inactive", value: "Inactive" },
  { label: "Under review", value: "Pending" },
];

export const YES_NO = [
  { label: "Yes", value: "Yes" },
  { label: "No", value: "No" },
];

export const SCHEDULE_VII = [
  { label: "Eradicating Hunger & Poverty", value: "Hunger_Poverty" },
  { label: "Promotion of Education", value: "Education" },
  { label: "Gender Equality & Empowerment", value: "Gender_Equality" },
  { label: "Ensuring Environmental Sustainability", value: "Environment" },
  { label: "Protection of National Heritage", value: "Heritage" },
  { label: "Rural Development Projects", value: "Rural_Development" },
  { label: "Healthcare & Sanitation", value: "Healthcare" },
  { label: "Slum Area Development", value: "Slum_Area" },
];

export const DOCUMENT_TYPES = [
  { label: "PAN Card", value: "PAN Card" },
  { label: "Aadhaar Card", value: "Aadhaar Card" },
  { label: "GST Certificate", value: "GST Certificate" },
  { label: "FCRA Certificate", value: "FCRA Certificate" },
  { label: "MOU Document", value: "MOU Document" },
  { label: "CSR Registration Certificate", value: "CSR Registration" },
  { label: "Other ID Proof", value: "Other ID Proof" },
];

export const generateDonorCode = () => {
  return "";
};

export const emptyBankDraft = () => ({
  account_holder_name: "",
  bank_name: "",
  branch: "",
  account_number: "",
  ifsc_code: "",
  account_type: "Savings",
  upi_id: "",
  primary: false,
});

export const emptyDocumentDraft = () => ({
  document_type: "PAN Card",
  file_name: "",
  file_url: "",
  remarks: "",
  upload_date: new Date().toISOString().slice(0, 10),
});

export const isImageFile = (fileName?: string, fileUrl?: string) => {
  const target = `${fileName || ""} ${fileUrl || ""}`.toLowerCase();
  return (
    /\.(png|jpe?g|gif|webp|bmp)$/i.test(target) ||
    target.startsWith("data:image/")
  );
};

export const hasBankDraftValue = (bank: any) =>
  [
    "bank_name",
    "branch",
    "account_holder_name",
    "account_number",
    "ifsc_code",
  ].some((field) => String(bank?.[field] || "").trim() !== "");

export const getPrimaryBankFromDetails = (bankDetails: any) => {
  if (!bankDetails?.bank_name && !bankDetails?.account_number) return null;
  return {
    account_holder_name: bankDetails.account_holder_name || "",
    bank_name: bankDetails.bank_name || "",
    branch: bankDetails.branch_name || bankDetails.branch || "",
    account_number: bankDetails.account_number || "",
    ifsc_code: bankDetails.ifsc_code || "",
    account_type: bankDetails.account_type || "Savings",
    upi_id: bankDetails.upi_id || "",
    primary: true,
  };
};

export const normalizeBankDetailsForForm = (bankDetails: any) => {
  const primary = getPrimaryBankFromDetails(bankDetails);
  const secondary = (bankDetails?.bank_accounts || []).map((account: any) => ({
    ...emptyBankDraft(),
    ...account,
    branch: account.branch || account.branch_name || "",
    primary: Boolean(account.primary),
  }));

  return {
    ...emptyForm().bank_details,
    bank_accounts: primary ? [primary, ...secondary] : secondary,
  };
};

export const emptyForm = (): Donation => ({
  donor_name: "",
  organization: "NGO Management System",
  source_acquisition: "",
  industry_sector: "",
  preferred_cause: "",
  donor_profile: {
    donor_id: generateDonorCode(),
    donor_type: "",
    alias_name: "",
    communication_preference: "Email",
    relationship_manager: "",
    donor_since: new Date().toISOString().slice(0, 10),
    status: "Active",
    tags: "",
    internal_notes: "",
  },
  contact_kyc: {
    email: "",
    mobile: "",
    alternate_mobile: "",
    website: "",
    address: "",
    city_id: "",
    city: "",
    state_id: "",
    state: "",
    country: "India",
    pincode: "",
    pan_number: "",
    gst_number: "",
    tan_number: "",
    cin_number: "",
    fcra_registration_no: "",
    kyc_status: "Pending",
  },
  bank_details: {
    bank_name: "",
    branch_name: "",
    account_holder_name: "",
    account_number: "",
    ifsc_code: "",
    account_type: "Savings",
    upi_id: "",
    primary_account: true,
    bank_accounts: [],
  },
  documents: [],
  csr_details: {
    csr_registration_number: "",
    csr_committee_contact: "",
    csr_committee_email: "",
    annual_csr_obligation: "",
    financial_year: "",
    csr_budget_allocation: "",
    schedule_vii_category: "",
    last_csr_report_received_date: "",
    next_csr_report_due_date: "",
    impact_assessment_required: "No",
    csr_remarks: "",
  },
  mou_details: {
    mou_reference_number: "",
    mou_signed: false,
    mou_date: "",
    mou_valid_till: "",
    reporting_frequency: "Quarterly",
    next_report_due_date: "",
    mou_focus_areas: "",
    mou_file: "",
  },
  donations: [],
  pledges: [],
  communications: [],
});

/* ─────────── main component ─────────── */
