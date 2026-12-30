import type { Donation } from "@/interface/donationInterface";

export const TABS = [
  { id: 0, label: "Donations & Payments", icon: "mgc_gift_line" },
  { id: 1, label: "Receipts & Reports", icon: "mgc_receipt_line" },
];

export const PAYMENT_MODES = [
  "NEFT",
  "UPI",
  "RTGS",
  "Cheque",
  "Bank Transfer",
  "Cash",
  "Online",
].map((v) => ({ label: v, value: v }));
export const PAYMENT_STATUSES = [
  "Received",
  "Processing",
].map((v) => ({ label: v, value: v }));
export const DONOR_TYPES = [
  "Individual",
  "Corporate",
  "Trust / Foundation",
  "Government",
  "NGO",
].map((v) => ({ label: v, value: v }));
export const DONOR_CATEGORIES = [
  "Existing Donor",
  "New Donor",
  "Walk-in Donor",
].map((v) => ({ label: v, value: v }));
export const COMM_PREFS = ["Email", "Phone", "WhatsApp", "Post"].map((v) => ({
  label: v,
  value: v,
}));
export const ACCOUNT_TYPES = ["Current", "Savings", "OD"].map((v) => ({
  label: v,
  value: v,
}));
export const FREQUENCIES = [
  "Monthly",
  "Quarterly",
  "Half-Yearly",
  "Yearly",
  "One-Time",
].map((v) => ({ label: v, value: v }));
export const COMM_TYPES = [
  "Email",
  "Call",
  "Meeting",
  "WhatsApp",
  "Letter",
].map((v) => ({ label: v, value: v }));
export const PRIORITIES = ["High", "Medium", "Low"].map((v) => ({
  label: v,
  value: v,
}));
export const STATUSES_GENERAL = [
  "Active",
  "Inactive",
  "Under Review",
  "Completed",
  "Cancelled",
].map((v) => ({ label: v, value: v }));
export const SCHEDULE_VII = [
  "Eradicating Hunger",
  "Promotion of Education",
  "Health",
  "Environment",
  "Social Business",
].map((v) => ({ label: v, value: v }));
export const YES_NO = [
  { label: "Yes", value: "Yes" },
  { label: "No", value: "No" },
];

export const DONATION_CATEGORY_FALLBACK = ["Monetary", "In-Kind"].map((v) => ({
  label: v,
  value: v,
}));

export const CURRENCIES = ["INR", "USD", "EUR", "GBP"].map((v) => ({
  label: v,
  value: v,
}));

export const PROJECT_OPTIONS = [
  "General fund",
  "Education fund",
  "Healthcare fund",
  "Women empowerment",
  "Emergency relief",
].map((v) => ({ label: v, value: v }));

export const IN_KIND_UNITS = ["Kg", "Pcs", "Ltr", "Box", "Bag", "Set"].map(
  (v) => ({
    label: v,
    value: v,
  }),
);

export const statusColor: Record<string, string> = {
  Success: "bg-green-100 text-green-700",
  Pending: "bg-yellow-100 text-yellow-700",
  "Under Review": "bg-yellow-100 text-yellow-700",
  Failed: "bg-red-100 text-red-700",
  Received: "bg-green-100 text-green-700",
  Processing: "bg-blue-100 text-blue-700",
  Active: "bg-green-100 text-green-700",
  Completed: "bg-green-100 text-green-700",
  Inactive: "bg-gray-100 text-gray-600",
  Cancelled: "bg-red-100 text-red-700",
};

/* ─────────────────────────────────────
   EMPTY FORM STATE
───────────────────────────────────── */
export const emptyForm = (): Donation => ({
  branch_id: "",
  receipt_no: "DON-" + Date.now().toString().slice(-8),
  donation_date: new Date().toISOString().split("T")[0],
  donor_name: "",
  anonymous_donor: "No",
  organization: "",
  donation_type: "",
  source_acquisition: "",
  preferred_cause: "",
  donation_category: "",
  industry_sector: "",
  payment_mode: "",
  payment_status: "",
  amount: undefined,
  transaction_ref: "",
  purpose: "",
  financial_year: "",
  is_80g_applicable: "Yes",
  is_fcra_donation: "No",
  project_linked: "",
  is_project_specific: false,
  restricted_project_id: "",
  restricted_project_name: "",
  currency: "INR",
  cheque_number: "",
  cheque_date: "",
  bank_name: "",
  account_holder_name: "",
  account_number: "",
  ifsc_code: "",
  branch_name: "",
  upi_id: "",
  gateway_name: "",
  reference_number: "",
  payment_date: "",
  clearance_status: "",
  recorded_by: "",
  tax_exemption_ref: "",
  notes: "",
  donor_profile: {
    donor_id: "",
    donor_type: "",
    donor_category: "",
    alias_name: "",
    communication_preference: "",
    industry_sector: "",
    preferred_cause: "",
    relationship_manager: "",
    donor_since: "",
    anonymous_donor: "No",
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
    city: "",
    state: "",
    country: "India",
    pincode: "",
    pan_number: "",
    gst_number: "",
    tan_number: "",
    cin_number: "",
    fcra_registration_no: "",
    kyc_status: "",
  },
  bank_details: {
    bank_name: "",
    branch_name: "",
    account_holder_name: "",
    account_number: "",
    ifsc_code: "",
    account_type: "",
    upi_id: "",
    primary_account: true,
    bank_accounts: [],
  },
  documents: [],
  csr_details: {
    csr_registration_number: "",
    csr_committee_contact: "",
    csr_committee_email: "",
    csr_committee_email2: "",
    annual_csr_obligation: "",
    financial_year: "",
    csr_budget_allocation: "",
    schedule_vii_category: "",
    last_csr_report_received_date: "",
    next_csr_report_due_date: "",
  },
  mou_details: {
    mou_reference_number: "",
    mou_signed: false,
    mou_date: "",
    mou_valid_till: "",
    reporting_frequency: "",
    next_report_due_date: "",
    mou_focus_areas: "",
    mou_file: "",
  },
  donations: [],
  pledges: [],
  communications: [],
  donation_items: [],
  payment_transactions: [],
  receipts: [],
});
