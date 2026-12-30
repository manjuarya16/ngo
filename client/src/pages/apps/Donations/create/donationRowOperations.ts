import type {
  Donation,
  DonationRowConfig,
} from "@/interface/donationInterface";

const parsePaymentMethodFromRemarks = (remarks: string): string => {
  const match = remarks?.match(/Payment Method:\s*([^|]+)/);
  return match ? match[1].trim() : "";
};

export const addDonationRow = (config: DonationRowConfig) => {
  const {
    editingDonationIndex,
    formData,
    setFormData,
    setEditingDonationIndex,
    setErrors,
    clearFormDonationFields,
    buildCurrentPaymentRowFn,
  } = config;

  // Ensure a receipt number exists even if the form field was cleared previously
  const receiptNo =
    formData.receipt_no || `DON-${Date.now().toString().slice(-8)}`;

  // Determine project-specificity strictly from the checkbox flag.
  // Do NOT use `|| formData.restricted_project_id` as a fallback — that would
  // incorrectly mark this row as project-specific when the user unchecked the
  // checkbox but a previous row had set restricted_project_id on the form state.
  const isProjectSpecific = Boolean(formData.is_project_specific);

  const donationRow = {
    donation_number: receiptNo,
    donation_date: formData.donation_date || "",
    donation_type: formData.donation_type || "",
    payment_method: formData.payment_mode || "",
    amount: formData.amount || "",
    status: formData.payment_status || "",
    purpose: formData.purpose || "",
    financial_year: formData.financial_year || "",
    donation_category: formData.donation_category || "",
    is_80g_applicable: formData.is_80g_applicable || "No",
    is_fcra_donation: formData.is_fcra_donation || "No",
    is_project_specific: isProjectSpecific,
    restricted_project_id: isProjectSpecific
      ? formData.restricted_project_id || ""
      : "",
    restricted_project_name: isProjectSpecific
      ? formData.restricted_project_name || formData.project_linked || ""
      : "",
    project_linked: isProjectSpecific
      ? formData.project_linked || formData.restricted_project_name || ""
      : "",
  };

  // Only build a payment row for monetary donations (not in-kind)
  const isInKind = String(formData.donation_category || "")
    .toLowerCase()
    .includes("kind");
  const paymentRowBase = isInKind ? null : buildCurrentPaymentRowFn();
  const paymentRow = paymentRowBase
    ? { ...paymentRowBase, donation_no: receiptNo }
    : null;

  setFormData((prev) => {
    const donations = [...(prev.donations || [])] as any[];
    const paymentTransactions = [...(prev.payment_transactions || [])] as any[];

    if (editingDonationIndex !== null) {
      // Capture the OLD donation_number before overwriting
      const oldDonationNo = (prev.donations?.[editingDonationIndex] as any)
        ?.donation_number;
      // Always update the donation row (both monetary and in-kind)
      donations[editingDonationIndex] = donationRow;

      if (paymentRow) {
        const pmtIdx = oldDonationNo
          ? paymentTransactions.findIndex(
              (p: any) => p.donation_no === oldDonationNo,
            )
          : -1;
        if (pmtIdx >= 0) {
          paymentTransactions[pmtIdx] = paymentRow;
        } else {
          paymentTransactions.push(paymentRow);
        }
      } else {
        // In-kind edit: remove any stale payment row for this donation
        const staleIdx = oldDonationNo
          ? paymentTransactions.findIndex(
              (p: any) => p.donation_no === oldDonationNo,
            )
          : -1;
        if (staleIdx >= 0) paymentTransactions.splice(staleIdx, 1);
      }
    } else {
      // Always add the donation row (both monetary and in-kind)
      donations.push(donationRow);
      if (paymentRow) paymentTransactions.push(paymentRow);
    }

    return clearFormDonationFields({
      ...prev,
      donations,
      payment_transactions: paymentTransactions,
    });
  });
  setEditingDonationIndex(null);
  setErrors((prev) => {
    const next = { ...prev };
    [
      "receipt_no",
      "donation_date",
      "donation_type",
      "donation_category",
      "payment_mode",
      "payment_status",
      "amount",
      "transaction_ref",
    ].forEach((field) => delete next[field]);
    return next;
  });
};

/**
 * Edit a donation payment row
 */
export const editDonationPaymentRow = (
  idx: number,
  formData: Donation,
  setFormData: (fn: (prev: Donation) => Donation) => void,
  setEditingDonationIndex: (idx: number | null) => void,
) => {
  const donation: any = (formData.donations || [])[idx] || {};
  const payment: any =
    (formData.payment_transactions || []).find(
      (p: any) => p.donation_no === donation.donation_number,
    ) || {};
  const amount: any = donation.amount || payment.amount;

  const isProj =
    donation.is_project_specific !== undefined
      ? Boolean(donation.is_project_specific)
      : Boolean(
          formData.is_project_specific ||
            formData.restricted_project_id ||
            (formData.donations || []).some((d: any) =>
              Boolean(d.is_project_specific || d.restricted_project_id),
            ),
        );
  const projId =
    donation.restricted_project_id ||
    formData.restricted_project_id ||
    (formData.donations || []).find((d: any) => d.restricted_project_id)
      ?.restricted_project_id ||
    "";
  const projName =
    donation.restricted_project_name ||
    donation.project_linked ||
    formData.restricted_project_name ||
    formData.project_linked ||
    (formData.donations || []).find(
      (d: any) => d.restricted_project_name || d.project_linked,
    )?.restricted_project_name ||
    "";

  setFormData((prev) => ({
    ...prev,
    receipt_no: donation.donation_number || payment.donation_no || "",
    donation_date: donation.donation_date || payment.transaction_date || "",
    donation_type: donation.donation_type || "",
    donation_category: donation.donation_category || "",
    payment_mode:
      payment.payment_method ||
      donation.payment_method ||
      parsePaymentMethodFromRemarks(payment.remarks || "") ||
      "",
    payment_status: payment.payment_status || donation.status || "",
    amount: amount === "" || amount === undefined ? undefined : Number(amount),
    transaction_ref: payment.transaction_ref || "",
    purpose: donation.purpose || "",
    financial_year: donation.financial_year || "",
    is_80g_applicable: donation.is_80g_applicable || "No",
    is_fcra_donation: donation.is_fcra_donation || "No",
    is_project_specific: isProj,
    restricted_project_id: isProj ? projId : "",
    restricted_project_name: isProj ? projName : "",
    project_linked: isProj ? projName : "",
    cheque_number: payment.cheque_number || "",
    cheque_date: payment.cheque_date || "",
    bank_name: payment.bank_name || "",
    account_holder_name: payment.account_holder_name || "",
    account_number: payment.account_number || "",
    ifsc_code: payment.ifsc_code || "",
    branch_name: payment.branch_name || "",
    upi_id: payment.upi_id || "",
    gateway_name: payment.gateway_name || "",
    reference_number: payment.reference_number || "",
    payment_date: payment.payment_date || payment.transaction_date || "",
    clearance_status: payment.clearance_status || "",
    notes: payment.remarks || prev.notes || "",
  }));
  setEditingDonationIndex(idx);
};

/**
 * Remove a donation payment row
 */
export const removeDonationPaymentRow = (
  idx: number,
  formData: Donation,
  setFormData: (fn: (prev: Donation) => Donation) => void,
  setEditingDonationIndex: (
    fn: (current: number | null) => number | null,
  ) => void,
) => {
  const donationNo = (formData.donations || [])[idx]?.donation_number;
  setFormData((prev) => ({
    ...prev,
    donations: (prev.donations || []).filter((_: any, i: number) => i !== idx),
    payment_transactions: donationNo
      ? (prev.payment_transactions || []).filter(
          (p: any) => p.donation_no !== donationNo,
        )
      : (prev.payment_transactions || []).filter(
          (_: any, i: number) => i !== idx,
        ),
  }));
  setEditingDonationIndex((current) => {
    if (current === null) return null;
    if (current === idx) return null;
    return current > idx ? current - 1 : current;
  });
};

/**
 * Add receipt row
 */
export const addReceiptRow = (
  formData: Donation,
  setFormData: (fn: (prev: Donation) => Donation) => void,
  addRowFn: (section: keyof Donation, template: any) => void,
  getPrimaryDonationSnapshot: () => any,
  isCsrDonationFn: (donation: any) => boolean,
) => {
  const donation = getPrimaryDonationSnapshot();
  const amount =
    Number(donation.amount || 0) ||
    (formData.donation_items || []).reduce(
      (sum: number, item: any) => sum + Number(item.estimated_value || 0),
      0,
    );

  addRowFn("receipts", {
    donation_no: donation.receipt_no || "",
    receipt_number: `RCPT-${Date.now().toString().slice(-6)}`,
    receipt_date: new Date().toISOString().slice(0, 10),
    amount: amount || "",
    receipt_for_csr: isCsrDonationFn(donation),
    notes: "",
    receipt_pdf: "",
  });
};
