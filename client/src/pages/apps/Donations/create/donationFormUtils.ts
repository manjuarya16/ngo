import type { Donation } from "@/interface/donationInterface";

export const buildPaymentRemarks = (formData: Donation, baseRemarks = "") => {
  const details = [
    ["UPI ID", formData.upi_id],
    ["Account Holder", formData.account_holder_name],
    ["Account Number", formData.account_number],
    ["IFSC", formData.ifsc_code],
    ["Branch", formData.branch_name],
    ["Gateway", formData.gateway_name],
    ["Reference Number", formData.reference_number],
    ["Clearance Status", formData.clearance_status],
  ]
    .filter(([, value]) => String(value || "").trim())
    .map(([label, value]) => `${label}: ${value}`);

  return [baseRemarks, ...details].filter(Boolean).join(" | ");
};

export const buildCurrentPaymentRow = (formData: Donation) => ({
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
  payment_status: formData.payment_status || "Received",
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

export const getPrimaryDonationSnapshot = (formData: Donation) => {
  const firstDonation: any = (formData.donations || [])[0] || {};
  const firstPayment: any = (formData.payment_transactions || [])[0] || {};
  const useListRow =
    !formData.receipt_no && Boolean(firstDonation.donation_number);

  return {
    receipt_no: useListRow
      ? firstDonation.donation_number || firstPayment.donation_no || ""
      : formData.receipt_no || "",
    donation_date: useListRow
      ? firstDonation.donation_date || firstPayment.transaction_date || ""
      : formData.donation_date || "",
    donation_type: useListRow
      ? firstDonation.donation_type || ""
      : formData.donation_type || "",
    donation_category: useListRow
      ? firstDonation.donation_category || ""
      : formData.donation_category || "",
    payment_mode: useListRow
      ? firstPayment.payment_method || firstDonation.payment_method || ""
      : formData.payment_mode || "",
    amount: useListRow
      ? firstDonation.amount || firstPayment.amount || undefined
      : formData.amount,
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
    is_80g_applicable: useListRow
      ? firstDonation.is_80g_applicable || "No"
      : formData.is_80g_applicable || "No",
    is_fcra_donation: useListRow
      ? firstDonation.is_fcra_donation || "No"
      : formData.is_fcra_donation || "No",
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
    notes: useListRow ? firstPayment.remarks || "" : formData.notes || "",
  };
};

export const buildPaymentRows = (formData: Donation) => {
  const rows = [...(formData.payment_transactions || [])];
  const hasCurrentPayment =
    formData.payment_mode ||
    formData.transaction_ref ||
    formData.amount ||
    formData.payment_status;

  if (hasCurrentPayment) {
    const currentRef = formData.transaction_ref || "";
    const alreadyExists = rows.some(
      (row: any) => row.transaction_ref === currentRef && currentRef,
    );
    if (!alreadyExists) {
      rows.unshift({
        ...buildCurrentPaymentRow(formData),
        transaction_ref: currentRef,
      });
    }
  }

  return rows;
};

export const getReceiptAmount = (formData: Donation, row: any) => {
  const baseAmount = Number(row.amount ?? formData.amount ?? 0);
  if (baseAmount > 0) return baseAmount;
  return (formData.donation_items || []).reduce(
    (sum: number, item: any) => sum + Number(item.estimated_value || 0),
    0,
  );
};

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

export const getDonationAmount = (
  formData: Donation,
  donation: any,
  payment?: any,
) => {
  const amount = Number(donation?.amount || payment?.amount || 0);
  if (amount > 0) return amount;
  if (
    String(donation?.donation_category || "")
      .toLowerCase()
      .includes("kind")
  ) {
    return (formData.donation_items || []).reduce(
      (sum: number, item: any) => sum + Number(item.estimated_value || 0),
      0,
    );
  }
  return 0;
};

export const buildReceiptRows = (
  formData: Donation,
  getReceiptAmountFn: (row: any) => number,
) =>
  (formData.receipts || []).map((row: any) => ({
    donation_no: row.donation_no || formData.receipt_no || "",
    receipt_number: row.receipt_number || "",
    receipt_date: row.receipt_date || new Date().toISOString().slice(0, 10),
    amount: getReceiptAmountFn(row) || "",
    receipt_for_csr: Boolean(row.receipt_for_csr),
    notes: row.notes || "",
    receipt_pdf: row.receipt_pdf || row.receipt_number || "",
    section_80g_ref: row.receipt_for_csr ? "80G" : "",
  }));
