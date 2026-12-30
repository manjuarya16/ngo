import type {
  Donation,
  DonationPrimarySnapshot,
  DonationPaymentRow,
  DonationReceiptRow,
} from "@/interface/donationInterface";

/* ─── DATA CLEARING ─── */
export const clearDonationTabFields = (data: Donation): Donation => {
  const existingProjectRow = (data.donations || []).find((d: any) => Boolean(d.is_project_specific));
  const isProjectSpecific = Boolean(
    existingProjectRow ||
      ((data.donations || []).length > 0 &&
        (data.donations || []).some((d: any) => Boolean(d.is_project_specific))),
  );
  const projectId = isProjectSpecific
    ? existingProjectRow?.restricted_project_id || data.restricted_project_id || ""
    : "";
  const projectName = isProjectSpecific
    ? existingProjectRow?.restricted_project_name ||
      existingProjectRow?.project_linked ||
      data.restricted_project_name ||
      data.project_linked ||
      ""
    : "";

  return {
    ...data,
    receipt_no: "",
    donation_date: new Date().toISOString().slice(0, 10),
    donation_type: "",
    donation_category: "",
    payment_mode: "",
    payment_status: "",
    amount: undefined,
    transaction_ref: "",
    purpose: "",
    financial_year: "",
    is_80g_applicable: "Yes",
    is_fcra_donation: "No",
    project_linked: projectName,
    is_project_specific: isProjectSpecific && Boolean(projectId),
    restricted_project_id: projectId,
    restricted_project_name: projectName,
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
  };
};

/* ─── PAYMENT REMARKS ─── */
export const buildPaymentRemarks = (formData: Donation, baseRemarks = "") => {
  const details = [
    ["Payment Method", formData.payment_mode],
    ["UPI ID", formData.upi_id],
    ["Account Holder", formData.account_holder_name],
    ["Account Number", formData.account_number],
    ["IFSC", formData.ifsc_code],
    ["Branch", formData.branch_name],
    ["Gateway", formData.gateway_name],
    ["Reference Number", formData.reference_number],
    ["Clearance Status", formData.clearance_status],
  ]
    .filter(([, fieldValue]) => String(fieldValue || "").trim())
    .map(([fieldLabel, fieldValue]) => `${fieldLabel}: ${fieldValue}`);

  return [baseRemarks, ...details].filter(Boolean).join(" | ");
};

/* ─── PAYMENT ROW BUILDER ─── */
export const buildCurrentPaymentRow = (
  formData: Donation,
): DonationPaymentRow => ({
  donation_no: formData.receipt_no || "",
  payment_method: formData.payment_mode || "",
  transaction_date:
    formData.payment_date ||
    formData.donation_date ||
    new Date().toISOString().slice(0, 10),
  payment_date: formData.payment_date || formData.donation_date || "",
  amount:
    formData.amount === undefined || formData.amount === null
      ? undefined
      : Number(formData.amount),
  payment_status: formData.payment_status || "",
  transaction_ref: formData.transaction_ref || "",
  cheque_number: formData.cheque_number || "",
  cheque_date: formData.cheque_date || "",
  bank_name: formData.bank_name || formData.bank_details?.bank_name || "",
  account_holder_name:
    formData.account_holder_name ||
    formData.bank_details?.account_holder_name ||
    "",
  account_number:
    formData.account_number || formData.bank_details?.account_number || "",
  ifsc_code: formData.ifsc_code || formData.bank_details?.ifsc_code || "",
  branch_name: formData.branch_name || formData.bank_details?.branch_name || "",
  upi_id: formData.upi_id || formData.bank_details?.upi_id || "",
  gateway_name: formData.gateway_name || "",
  reference_number: formData.reference_number || "",
  clearance_status: formData.clearance_status || "",
  remarks: buildPaymentRemarks(formData, formData.notes || ""),
});

/* ─── PARSE PAYMENT METHOD FROM REMARKS ─── */
const parsePaymentMethodFromRemarks = (remarks: string): string => {
  const match = remarks?.match(/Payment Method:\s*([^|]+)/);
  return match ? match[1].trim() : "";
};

/* ─── PRIMARY DONATION SNAPSHOT ─── */
export const getPrimaryDonationSnapshot = (
  formData: Donation,
): DonationPrimarySnapshot => {
  const donations: any[] = formData.donations || [];
  const allPayments: any[] = formData.payment_transactions || [];
  const firstDonation: any = donations[0] || {};
  const firstPayment: any = allPayments[0] || {};
  const useListRow =
    !formData.receipt_no && Boolean(firstDonation.donation_number);

  // donation_no must never be null — always fall back to a saved row or generate one
  const resolvedReceiptNo =
    formData.receipt_no ||
    firstDonation.donation_number ||
    firstPayment.donation_no ||
    `DON-${Date.now().toString().slice(-8)}`;
  // For amount: if multiple payments, sum them all
  const totalPaymentsAmount = allPayments.reduce(
    (sum: number, p: any) => sum + Number(p.amount || 0),
    0,
  );
  const resolvedAmount = useListRow
    ? totalPaymentsAmount ||
      firstDonation.amount ||
      firstPayment.amount ||
      undefined
    : formData.amount;

  return {
    receipt_no: resolvedReceiptNo,
    donation_date: useListRow
      ? firstDonation.donation_date || firstPayment.transaction_date || ""
      : formData.donation_date || firstDonation.donation_date || "",
    donation_type: useListRow
      ? firstDonation.donation_type || ""
      : formData.donation_type || "",
    donation_category: useListRow
      ? firstDonation.donation_category || ""
      : formData.donation_category || firstDonation.donation_category || "",
    payment_mode:
      formData.payment_mode ||
      firstPayment.payment_method ||
      firstPayment.payment_mode ||
      firstDonation.payment_method ||
      firstDonation.payment_mode ||
      parsePaymentMethodFromRemarks(firstPayment.remarks || "") ||
      "",
    amount: resolvedAmount,
    payment_status: useListRow
      ? firstPayment.payment_status || firstDonation.status || "Received"
      : formData.payment_status || "",
    transaction_ref: useListRow
      ? firstPayment.transaction_ref || ""
      : formData.transaction_ref || "",
    purpose: useListRow ? firstDonation.purpose || "" : formData.purpose || "",
    financial_year: useListRow
      ? firstDonation.financial_year || ""
      : formData.financial_year || "",
    is_project_specific: useListRow
      ? Boolean(firstDonation.is_project_specific)
      : Boolean(formData.is_project_specific),
    restricted_project_id: useListRow
      ? firstDonation.restricted_project_id || ""
      : formData.restricted_project_id || "",
    restricted_project_name: useListRow
      ? firstDonation.restricted_project_name || firstDonation.project_linked || ""
      : formData.restricted_project_name || formData.project_linked || "",
    project_linked: useListRow
      ? firstDonation.project_linked || firstDonation.restricted_project_name || ""
      : formData.project_linked || formData.restricted_project_name || "",
    is_80g_applicable: useListRow
      ? firstDonation.is_80g_applicable || "No"
      : formData.is_80g_applicable || "No",
    is_fcra_donation: useListRow
      ? firstDonation.is_fcra_donation || "No"
      : formData.is_fcra_donation || "No",
    notes: useListRow ? firstPayment.remarks || "" : formData.notes || "",
  };
};

/* ─── PAYMENT ROWS BUILDER ─── */
export const buildPaymentRows = (formData: Donation) => {
  // Return only the already-committed payment_transactions rows.
  // Never prepend the current (cleared) form fields — those were already
  // captured by addDonationRow when the user clicked "Save" per row.
  return [...(formData.payment_transactions || [])];
};

/* ─── RECEIPT AMOUNT ─── */
export const getReceiptAmount = (row: any, formData: Donation) => {
  const baseAmount = Number(row.amount ?? formData.amount ?? 0);
  if (baseAmount > 0) return baseAmount;
  return (formData.donation_items || []).reduce(
    (sum: number, item: any) => sum + Number(item.estimated_value || 0),
    0,
  );
};

export const isPaymentReceived = (payment: any) => {
  const status = String(payment?.payment_status || payment?.status || "")
    .trim()
    .toLowerCase();
  return status === "received";
};

export const shouldIncludeDonationAmount = (donation: any, payment?: any) => {
  const isInKind = String(donation?.donation_category || "")
    .toLowerCase()
    .includes("kind");
  if (isInKind) return true;

  const status = String(
    payment?.payment_status || payment?.status || donation?.status || "",
  )
    .trim()
    .toLowerCase();

  return status === "received";
};

/* ─── CSR DONATION CHECK ─── */
export const isCsrDonation = (donation: any) => {
  const markers = [
    donation?.is_csr,
    donation?.receipt_for_csr,
    donation?.donation_type,
    donation?.donation_category,
    donation?.payment_method,
    donation?.payment_mode,
    donation?.status,
  ];

  return markers.some((value) => {
    if (value === true) return true;
    const normalized = String(value || "").toLowerCase();
    return normalized === "csr" || normalized.includes("csr");
  });
};

/* ─── DONATION AMOUNT ─── */
export const getDonationAmount = (
  donation: any,
  formData?: Donation,
  payment?: any,
) => {
  const amount = Number(donation?.amount || payment?.amount || 0);
  if (amount > 0) return amount;
  if (
    String(donation?.donation_category || "")
      .toLowerCase()
      .includes("kind")
  ) {
    return (formData?.donation_items || []).reduce(
      (sum: number, item: any) => sum + Number(item.estimated_value || 0),
      0,
    );
  }
  return 0;
};

/* ─── RECEIPT ROWS BUILDER ─── */
export const buildReceiptRows = (formData: Donation): DonationReceiptRow[] =>
  (formData.receipts || []).map((row: any) => ({
    donation_no: row.donation_no || formData.receipt_no || "",
    receipt_number: row.receipt_number || "",
    receipt_date: row.receipt_date || new Date().toISOString().slice(0, 10),
    amount: getReceiptAmount(row, formData) || "",
    receipt_for_csr: Boolean(row.receipt_for_csr),
    notes: row.notes || "",
    receipt_pdf: row.receipt_pdf || row.receipt_number || "",
    section_80g_ref: row.receipt_for_csr ? "80G" : "",
  }));

/* ─── TAB DATA MAPPING ─── */
export const getTabData = (
  tabIndex: number,
  formData: Donation,
  getPrimaryDonationSnapshotFn: (form: Donation) => any,
) => {
  switch (tabIndex) {
    case 0: // Donor Profile
      return {
        donor_id: formData.donor_profile?.donor_id,
        donor_name: formData.donor_name,
        alias_name: formData.donor_profile?.alias_name,
        donor_type: formData.donor_profile?.donor_type,
        donor_category: formData.donor_profile?.donor_category,
        source_acquisition: formData.source_acquisition,
        industry_sector: formData.industry_sector,
        preferred_cause: formData.preferred_cause,
        communication_preference:
          formData.donor_profile?.communication_preference,
        relationship_manager: formData.donor_profile?.relationship_manager,
        donor_since: formData.donor_profile?.donor_since,
        anonymous_donor: formData.donor_profile?.anonymous_donor,
        status: formData.donor_profile?.status,
        tags: formData.donor_profile?.tags,
        internal_notes: formData.donor_profile?.internal_notes,
      };
    case 1: // Contact & Compliance
      return {
        email: formData.contact_kyc?.email,
        mobile: formData.contact_kyc?.mobile,
        alternate_mobile: formData.contact_kyc?.alternate_mobile,
        website: formData.contact_kyc?.website,
        address: formData.contact_kyc?.address,
        city: formData.contact_kyc?.city,
        state: formData.contact_kyc?.state,
        country: formData.contact_kyc?.country,
        pincode: formData.contact_kyc?.pincode,
        pan_number: formData.contact_kyc?.pan_number,
        gst_number: formData.contact_kyc?.gst_number,
        tan_number: formData.contact_kyc?.tan_number,
        cin_number: formData.contact_kyc?.cin_number,
        fcra_registration_no: formData.contact_kyc?.fcra_registration_no,
        kyc_status: formData.contact_kyc?.kyc_status,
      };
    case 2: // Bank & Financial Details
      return {
        bank_name: formData.bank_details?.bank_name,
        branch_name: formData.bank_details?.branch_name,
        account_holder_name: formData.bank_details?.account_holder_name,
        account_number: formData.bank_details?.account_number,
        ifsc_code: formData.bank_details?.ifsc_code,
        account_type: formData.bank_details?.account_type,
        upi_id: formData.bank_details?.upi_id,
        primary_account: formData.bank_details?.primary_account,
        bank_accounts: formData.bank_details?.bank_accounts || [],
      };
    case 3: // Documents
      return (formData.documents || []).map((doc: any) => ({
        ...doc,
        file_url: doc.file_url || doc.file_name || "",
      }));
    case 4: // CSR Details (merged: CSR + MOU)
      return {
        csr_details: formData.csr_details || {},
        mou_details: formData.mou_details || {},
      };
    case 5: {
      const donation = getPrimaryDonationSnapshotFn(formData);

      return {
        id: formData.donation_id,
        donation_id: formData.donation_id,
        receipt_no: donation.receipt_no,
        donation_date: donation.donation_date,
        donation_type: donation.donation_type,
        donation_category: donation.donation_category,
        payment_mode: donation.payment_mode,
        amount: donation.amount,
        payment_status: donation.payment_status,
        transaction_ref: donation.transaction_ref,
        purpose: donation.purpose,
        financial_year: donation.financial_year,
        is_80g_applicable: donation.is_80g_applicable,
        is_fcra_donation: donation.is_fcra_donation,
        project_linked: donation.project_linked,
        is_project_specific: donation.is_project_specific,
        restricted_project_id: donation.restricted_project_id,
        currency: formData.currency,
        recorded_by: formData.recorded_by,
        tax_exemption_ref: formData.tax_exemption_ref,
        notes: donation.notes,
        branch_id: formData.branch_id ? Number(formData.branch_id) : null,
        donations: formData.donations || [],
        donation_items: formData.donation_items || [],
        payment_transactions: formData.payment_transactions || [],
      };
    }
    case 6: // Pledges & Communications (merged)
      return {
        pledges: formData.pledges || [],
        communications: (formData.communications || []).map((c: any) => ({
          ...c,
          description: c.description || "",
          priority: c.priority || "",
        })),
      };
    case 7: // Receipts & Reports
      return {
        receipts: (formData.receipts || []).map((r: any) => ({
          ...r,
          section_80g_ref: r.receipt_for_csr ? "CSR" : null,
          receipt_pdf: r.receipt_pdf || r.receipt_number || "",
        })),
      };
    default:
      return {};
  }
};
