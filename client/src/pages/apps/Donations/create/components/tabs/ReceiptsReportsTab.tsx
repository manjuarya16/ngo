import React from "react";
import {
  Field,
  Input,
  Select,
  Textarea,
  SectionCard,
  SubTabs,
} from "../FormComponents";
import {
  CURRENCIES,
  PAYMENT_MODES,
  PAYMENT_STATUSES,
  PROJECT_OPTIONS,
  YES_NO,
} from "../constants";
import type {
  Donation,
  DonationRecptProps,
} from "@/interface/donationInterface";
import {
  isPaymentReceived,
  shouldIncludeDonationAmount,
} from "../../donationBusinessLogic";

const ReceiptsReportsTab: React.FC<DonationRecptProps> = (props) => {
  const {
    formData,
    setFormData,
    errors,
    donorId,
    handleDonorSelect,
    isView,
    loading,
    donors,
    handleChange,
    isInKindDonation,
    isMonetaryDonation,
    donationCategoryOptions,
    donationTypeOptions,
    dropdownsLoading,
    mergeOpts,
    addDonationRow,
    editingDonationIndex,
    statusColor,
    editDonationPaymentRow,
    removeDonationPaymentRow,
    removeRow,
    showItemsModal,
    setShowItemsModal,
    selectedItemsMap,
    setSelectedItemsMap,
    itemsFilter,
    setItemsFilter,
    filteredDonationItemOptions,
    toggleSelectedItem,
    selectedCount,
    addSelectedItems,
    receiptSubTab,
    setReceiptSubTab,
    addReceiptRow,
    getPrimaryDonationSnapshot,
    isCsrDonation,
    getDonationAmount,
    downloadReceiptPdf,
    downloadReportPdf,
    updateRow,
    exportDonorData,
    printDonorProfile,
    shareDonorProfile,
  } = props;

  const render = () => {
    const receipts = formData.receipts || [];
    const donations = formData.donations || [];
    const payments = formData.payment_transactions || [];
    const items = formData.donation_items || [];
    const primaryDonation = getPrimaryDonationSnapshot();

    // Only count "Received" monetary payments — exclude in-kind donations
    const receivedPayments = payments.filter((p: any) => {
      // Only count payments from monetary (non in-kind) donations
      const correspondingDonation = donations.find(
        (d: any) =>
          String(d.donation_number || "").trim() ===
          String(p?.donation_no || "").trim(),
      );
      const isInKind = correspondingDonation
        ? String(correspondingDonation.donation_category || "")
            .toLowerCase()
            .includes("kind")
        : false;
      // Only include if: monetary donation AND payment received
      return !isInKind && isPaymentReceived(p);
    });

    const combinedRows = donations.length
      ? donations.map((donation: any) => ({
          donation,
          // For in-kind donations there is no payment row — use empty object
          payment: String(donation.donation_category || "")
            .toLowerCase()
            .includes("kind")
            ? {}
            : payments.find(
                (p: any) =>
                  String(p?.donation_no || "").trim() ===
                  String(donation?.donation_number || "").trim(),
              ) || {},
        }))
      : [{ donation: primaryDonation, payment: payments[0] || {} }];

    // Only monetary donations have payment rows
    const monetaryDonations = donations.filter(
      (d: any) =>
        !String(d.donation_category || "")
          .toLowerCase()
          .includes("kind"),
    );
    // Calculate CSR amounts from CSR-marked donations only
    const csrRows = combinedRows.filter(({ donation }) =>
      isCsrDonation(donation),
    );
    const csrDonationAmount = csrRows.reduce((sum: number, row: any) => {
      // Only count received monetary donations
      const isInKind = String(row.donation.donation_category || "")
        .toLowerCase()
        .includes("kind");
      if (isInKind) return sum;
      const isEligible = shouldIncludeDonationAmount(row.donation, row.payment);
      return (
        sum + (isEligible ? getDonationAmount(row.donation, row.payment) : 0)
      );
    }, 0);
    const csrReceived = csrRows.reduce((sum: number, row: any) => {
      // Only count received monetary donations
      const isInKind = String(row.donation.donation_category || "")
        .toLowerCase()
        .includes("kind");
      if (isInKind) return sum;
      const isEligible = shouldIncludeDonationAmount(row.donation, row.payment);
      return sum + (isEligible ? Number(row.payment?.amount || 0) : 0);
    }, 0);
    // Total monetary donation amount (excluding in-kind items)
    const totalDonationAmount =
      monetaryDonations.reduce((sum: number, donation: any) => {
        const pmt =
          payments.find(
            (p: any) =>
              String(p?.donation_no || "").trim() ===
              String(donation?.donation_number || "").trim(),
          ) || {};
        const isEligible = shouldIncludeDonationAmount(donation, pmt);
        return sum + (isEligible ? getDonationAmount(donation, pmt) : 0);
      }, 0) || Number(primaryDonation.amount || 0);
    // Total received: sum of all "Received" monetary payments
    const totalReceived =
      receivedPayments.reduce(
        (sum: number, payment: any) => sum + Number(payment.amount || 0),
        0,
      ) || totalDonationAmount;
    const displayReceipt = receipts[0] || {
      receipt_number: `RCPT-${Date.now().toString().slice(-6)}`,
      receipt_date: new Date().toISOString().slice(0, 10),
      donation_no: primaryDonation.receipt_no,
      amount:
        totalReceived ||
        Number(primaryDonation.amount || 0) ||
        items.reduce(
          (sum: number, item: any) => sum + Number(item.estimated_value || 0),
          0,
        ),
      receipt_for_csr: isCsrDonation(primaryDonation),
      notes: primaryDonation.notes,
    };
    const totalInKindValue = items.reduce(
      (sum: number, item: any) => sum + Number(item.estimated_value || 0),
      0,
    );
    const pendingAmount = Math.max(totalDonationAmount - totalReceived, 0);
    const fmtAmount = (value: any) =>
      `${formData.currency || "INR"} ${Number(value || 0).toLocaleString("en-IN")}`;
    const reportStats = [
      {
        label: "Donation Value",
        value: fmtAmount(totalDonationAmount + totalInKindValue),
        icon: "mgc_gift_line",
      },
      {
        label: "Received",
        value: fmtAmount(totalReceived),
        icon: "mgc_bank_card_line",
      },
      {
        label: "Receipts",
        value: String(receipts.length),
        icon: "mgc_receipt_line",
      },
      {
        label: "In-Kind Items",
        value: String(items.length),
        icon: "mgc_package_line",
      },
    ];
    const allocationRows = [
      {
        label:
          primaryDonation.purpose || formData.project_linked || "General fund",
        amount: totalDonationAmount,
      },
      {
        label: "In-kind support",
        amount: totalInKindValue,
      },
      {
        label: "Pending / unrealized",
        amount: pendingAmount,
      },
    ].filter((row) => row.amount > 0);
    const maxAllocation = Math.max(
      ...allocationRows.map((row) => Number(row.amount || 0)),
      1,
    );

    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Receipts Card */}
        <SectionCard title="Receipts & Reports" className="lg:col-span-2">
          <SubTabs
            tabs={["Receipts"]}
            activeTab={receiptSubTab}
            onChange={setReceiptSubTab}
          />

          {receiptSubTab === 0 && (
            <>
              <div className="mb-5 overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-900">
                <div className="bg-blue-700 px-6 py-5 text-white">
                  <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-blue-100">
                        Donation Receipt
                      </p>
                      <h5 className="mt-1 text-xl font-semibold">
                        NGO Management Trust
                      </h5>
                      <p className="mt-1 text-sm text-blue-100">
                        Registered charitable organization | 80G eligible
                      </p>
                    </div>
                    <div className="text-left md:text-right">
                      <p className="text-xs uppercase text-blue-100">
                        Receipt No
                      </p>
                      <p className="text-base font-semibold">
                        {displayReceipt.receipt_number || "-"}
                      </p>
                      <p className="mt-1 text-sm text-blue-100">
                        {displayReceipt.receipt_date || "-"}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="grid gap-0 md:grid-cols-[1.2fr_0.8fr]">
                  <div className="space-y-5 p-6">
                    <div>
                      <p className="text-xs font-semibold uppercase text-gray-400">
                        Received From
                      </p>
                      <h6 className="mt-1 text-lg font-semibold text-gray-900 dark:text-gray-100">
                        {formData.donor_name || "Donor Name"}
                      </h6>
                      <p className="text-sm text-gray-500">
                        {formData.organization || "Individual donor"}
                      </p>
                      <p className="mt-2 max-w-xl text-sm text-gray-600 dark:text-gray-300">
                        {formData.contact_kyc?.address ||
                          "Donor address will appear here after contact details are saved."}
                      </p>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {[
                        [
                          "Donation No",
                          donations.length > 1
                            ? `${donations.length} donations`
                            : displayReceipt.donation_no ||
                              primaryDonation.receipt_no ||
                              "-",
                        ],
                        [
                          "Payment Mode",
                          donations.length > 1
                            ? "Multiple"
                            : primaryDonation.payment_mode ||
                              formData.payment_mode ||
                              "-",
                        ],
                        [
                          "Transaction Ref",
                          donations.length > 1
                            ? "Multiple"
                            : primaryDonation.transaction_ref ||
                              formData.transaction_ref ||
                              "-",
                        ],
                        [
                          "Purpose",
                          primaryDonation.purpose ||
                            formData.purpose ||
                            formData.project_linked ||
                            "General fund",
                        ],
                      ].map(([label, value]) => (
                        <div
                          key={label}
                          className="rounded-md border border-gray-100 p-3 dark:border-gray-700"
                        >
                          <p className="text-xs uppercase text-gray-400">
                            {label}
                          </p>
                          <p className="mt-1 text-sm font-medium text-gray-800 dark:text-gray-100">
                            {value}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="border-t border-gray-200 bg-gray-50 p-6 dark:border-gray-700 dark:bg-gray-800/50 md:border-l md:border-t-0">
                    {/* Show monetary amount if there is any amount */}
                    {(totalReceived > 0 ||
                      Number(primaryDonation.amount || 0) > 0) && (
                      <div
                        className={
                          items.length > 0
                            ? "mb-5 border-b border-dashed border-gray-300 pb-5 dark:border-gray-600"
                            : ""
                        }
                      >
                        <p className="text-xs font-semibold uppercase text-gray-400">
                          {donations.length > 1
                            ? "Total Amount Received"
                            : "Amount Received"}
                        </p>
                        <p className="mt-2 text-3xl font-bold text-gray-900 dark:text-gray-100">
                          {fmtAmount(totalReceived || primaryDonation.amount)}
                        </p>
                        {donations.length > 1 ? (
                          <div className="mt-3 space-y-1">
                            {combinedRows
                              .filter(({ donation, payment }: any) => {
                                // Only show MONETARY donations with "Received" status
                                const isInKind = String(
                                  donation.donation_category || "",
                                )
                                  .toLowerCase()
                                  .includes("kind");
                                if (isInKind) return false; // Exclude in-kind from monetary listing
                                return isPaymentReceived(payment);
                              })
                              .map(
                                ({ donation, payment }: any, idx: number) => {
                                  const rowAmt = Number(
                                    donation.amount || payment.amount || 0,
                                  );
                                  const status =
                                    donation.status ||
                                    payment.payment_status ||
                                    "";
                                  return (
                                    <div
                                      key={idx}
                                      className="flex items-center justify-between text-xs text-gray-500 border-b border-gray-100 dark:border-gray-700 pb-1"
                                    >
                                      <span className="font-medium text-gray-700 dark:text-gray-300">
                                        {donation.donation_number ||
                                          donation.receipt_no ||
                                          `Donation ${idx + 1}`}
                                      </span>
                                      <span className="font-medium">
                                        {fmtAmount(rowAmt)}
                                      </span>
                                      <span className="text-gray-400">
                                        {payment.payment_method ||
                                          donation.payment_method ||
                                          "-"}
                                      </span>
                                      <span
                                        className={`rounded-full px-2 py-0.5 text-xs ${statusColor[status] || "bg-gray-100 text-gray-600"}`}
                                      >
                                        {status || "Draft"}
                                      </span>
                                    </div>
                                  );
                                },
                              )}
                          </div>
                        ) : (
                          <div className="mt-4 space-y-2 text-sm">
                            <div className="flex items-center justify-between">
                              <span className="text-gray-500">
                                Payment Mode
                              </span>
                              <span className="font-medium text-gray-800 dark:text-gray-100">
                                {primaryDonation.payment_mode || "-"}
                              </span>
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="text-gray-500">
                                Transaction Ref
                              </span>
                              <span className="font-medium text-gray-800 dark:text-gray-100">
                                {primaryDonation.transaction_ref || "-"}
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Show in-kind items if any */}
                    {items.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold uppercase text-gray-400">
                          In-Kind Contribution
                        </p>
                        {totalInKindValue > 0 && (
                          <p className="mt-1 text-2xl font-bold text-gray-900 dark:text-gray-100">
                            {fmtAmount(totalInKindValue)}
                          </p>
                        )}
                        <div className="mt-3 space-y-2">
                          {items.map((item: any, idx: number) => (
                            <div
                              key={idx}
                              className="flex items-start justify-between rounded-md bg-white border border-gray-100 px-3 py-2 dark:border-gray-700 dark:bg-gray-900"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <i className="mgc_package_line text-blue-500 shrink-0" />
                                <div className="min-w-0">
                                  <p className="text-sm font-medium text-gray-800 dark:text-gray-100 truncate">
                                    {item.item_name || "-"}
                                  </p>
                                  <p className="text-xs text-gray-400">
                                    {item.donation_category ||
                                      item.category ||
                                      "-"}
                                  </p>
                                </div>
                              </div>
                              <div className="text-right shrink-0 ml-2">
                                <p className="text-xs font-semibold text-gray-700 dark:text-gray-200">
                                  {item.quantity || 0} {item.unit || ""}
                                </p>
                                {item.estimated_value > 0 && (
                                  <p className="text-xs text-gray-400">
                                    {fmtAmount(item.estimated_value)}
                                  </p>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Fallback when nothing is filled yet */}
                    {totalReceived === 0 &&
                      Number(primaryDonation.amount || 0) === 0 &&
                      items.length === 0 && (
                        <p className="text-sm text-gray-400">
                          No donation details available yet.
                        </p>
                      )}

                    <div className="mt-5 space-y-2 border-t border-gray-200 pt-4 text-sm dark:border-gray-700">
                      <div className="flex items-center justify-between">
                        <span className="text-gray-500">80G Applicable</span>
                        <span className="font-medium text-gray-800 dark:text-gray-100">
                          {displayReceipt.receipt_for_csr ? "Yes" : "No"}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-gray-500">FCRA Donation</span>
                        <span className="font-medium text-gray-800 dark:text-gray-100">
                          {primaryDonation.is_fcra_donation || "No"}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-gray-500">Financial Year</span>
                        <span className="font-medium text-gray-800 dark:text-gray-100">
                          {primaryDonation.financial_year || "-"}
                        </span>
                      </div>
                    </div>
                    <div className="mt-6 border-t border-dashed border-gray-300 pt-4 text-right dark:border-gray-600">
                      <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">
                        Authorized Signatory
                      </p>
                      <p className="text-xs text-gray-400">
                        For NGO Management Trust
                      </p>
                    </div>
                  </div>
                </div>
                <div className="flex flex-col gap-3 border-t border-gray-200 px-6 py-4 dark:border-gray-700 md:flex-row md:items-center md:justify-between">
                  <p className="text-xs text-gray-500">
                    This receipt is generated for donor acknowledgement and NGO
                    accounting records.
                  </p>
                  <button
                    type="button"
                    onClick={() => downloadReceiptPdf(receipts[0])}
                    className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                  >
                    <i className="mgc_download_line" /> Download PDF
                  </button>
                </div>
              </div>
            </>
          )}

          {receiptSubTab === 1 && (
            <div className="space-y-5">
              <div className="grid gap-3 md:grid-cols-4">
                {reportStats.map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-900"
                  >
                    <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-md bg-blue-50 text-blue-600 dark:bg-blue-900/20">
                      <i className={`${stat.icon} text-lg`} />
                    </div>
                    <p className="text-xs uppercase text-gray-400">
                      {stat.label}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-gray-800 dark:text-gray-100">
                      {stat.value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="grid gap-5 lg:grid-cols-2">
                <div className="rounded-lg border border-gray-200 p-4 dark:border-gray-700">
                  <h6 className="text-sm font-semibold text-gray-800 dark:text-gray-100">
                    Donor Statement
                  </h6>
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50 text-xs uppercase text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                        <tr>
                          {[
                            "Donation No",
                            "Date",
                            "Purpose",
                            "Amount",
                            "Status",
                          ].map((header) => (
                            <th key={header} className="px-3 py-2 text-left">
                              {header}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                        {(donations.length
                          ? donations.filter((d: any) => {
                              // For in-kind keep all; for monetary only show received rows
                              if (
                                String(d.donation_category || "")
                                  .toLowerCase()
                                  .includes("kind")
                              )
                                return true;
                              const pmt =
                                payments.find(
                                  (p: any) =>
                                    String(p?.donation_no || "").trim() ===
                                    String(d?.donation_number || "").trim(),
                                ) || {};
                              return shouldIncludeDonationAmount(d, pmt);
                            })
                          : receivedPayments.length
                            ? receivedPayments.map((p: any) => ({
                                donation_number:
                                  p.donation_no || primaryDonation.receipt_no,
                                donation_date:
                                  p.transaction_date ||
                                  primaryDonation.donation_date,
                                purpose: primaryDonation.purpose,
                                amount: p.amount,
                                status:
                                  p.payment_status ||
                                  primaryDonation.payment_status,
                                donation_category:
                                  primaryDonation.donation_category,
                              }))
                            : [primaryDonation]
                        ).map((row: any, index: number) => {
                          const isInKindRow = String(
                            row.donation_category || "",
                          )
                            .toLowerCase()
                            .includes("kind");
                          const pmt =
                            payments.find(
                              (p: any) =>
                                String(p?.donation_no || "").trim() ===
                                String(row?.donation_number || "").trim(),
                            ) || {};
                          const displayAmt = isInKindRow
                            ? totalInKindValue
                            : shouldIncludeDonationAmount(row, pmt)
                              ? getDonationAmount(row, pmt)
                              : 0;
                          return (
                            <tr key={index}>
                              <td className="px-3 py-2 font-medium text-blue-600">
                                {row.donation_number || row.receipt_no || "-"}
                              </td>
                              <td className="px-3 py-2">
                                {row.donation_date || "-"}
                              </td>
                              <td className="px-3 py-2">
                                {row.purpose || primaryDonation.purpose || "-"}
                              </td>
                              <td className="px-3 py-2">
                                {isInKindRow
                                  ? `In-Kind: ${fmtAmount(displayAmt)}`
                                  : fmtAmount(displayAmt)}
                              </td>
                              <td className="px-3 py-2">
                                <span
                                  className={`rounded-full px-2 py-0.5 text-xs ${statusColor[row.status || primaryDonation.payment_status] || "bg-gray-100 text-gray-600"}`}
                                >
                                  {row.status ||
                                    primaryDonation.payment_status ||
                                    "Draft"}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="rounded-lg border border-gray-200 p-4 dark:border-gray-700">
                  <h6 className="text-sm font-semibold text-gray-800 dark:text-gray-100">
                    Fund Allocation
                  </h6>
                  <div className="mt-4 space-y-4">
                    {allocationRows.length > 0 ? (
                      allocationRows.map((row) => (
                        <div key={row.label}>
                          <div className="mb-1 flex items-center justify-between text-sm">
                            <span className="text-gray-600 dark:text-gray-300">
                              {row.label}
                            </span>
                            <span className="font-medium text-gray-800 dark:text-gray-100">
                              {fmtAmount(row.amount)}
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-gray-100 dark:bg-gray-800">
                            <div
                              className="h-2 rounded-full bg-blue-600"
                              style={{
                                width: `${Math.max(
                                  8,
                                  Math.round(
                                    (row.amount / maxAllocation) * 100,
                                  ),
                                )}%`,
                              }}
                            />
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="py-6 text-center text-sm text-gray-400">
                        No donation values available for allocation.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {receiptSubTab === 2 && (
            <div className="space-y-5">
              {csrRows.length === 0 && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-900/40 dark:bg-amber-900/10 dark:text-amber-200">
                  No CSR-marked donations found. Non-CSR donations are excluded
                  from this report.
                </div>
              )}
              <div className="rounded-lg border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-900">
                <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase text-blue-600">
                      CSR Compliance Snapshot
                    </p>
                    <h5 className="mt-1 text-lg font-semibold text-gray-900 dark:text-gray-100">
                      {formData.organization ||
                        formData.donor_name ||
                        "CSR Donor"}
                    </h5>
                    <p className="mt-1 text-sm text-gray-500">
                      Schedule VII:{" "}
                      {formData.csr_details?.schedule_vii_category ||
                        primaryDonation.purpose ||
                        "-"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => downloadReportPdf("CSR Utilization Report")}
                    className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                  >
                    <i className="mgc_download_line" /> Download Report
                  </button>
                </div>

                <div className="mt-5 grid gap-3 md:grid-cols-3">
                  {[
                    [
                      "CSR Obligation",
                      formData.csr_details?.annual_csr_obligation || "-",
                    ],
                    [
                      "Budget Allocation",
                      formData.csr_details?.csr_budget_allocation ||
                        fmtAmount(csrDonationAmount),
                    ],
                    [
                      "Next Report Due",
                      formData.csr_details?.next_csr_report_due_date ||
                        formData.mou_details?.next_report_due_date ||
                        "-",
                    ],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      className="rounded-md bg-gray-50 p-3 dark:bg-gray-800"
                    >
                      <p className="text-xs uppercase text-gray-400">{label}</p>
                      <p className="mt-1 text-sm font-semibold text-gray-800 dark:text-gray-100">
                        {value}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid gap-5 lg:grid-cols-2">
                <div className="rounded-lg border border-gray-200 p-4 dark:border-gray-700">
                  <h6 className="text-sm font-semibold text-gray-800 dark:text-gray-100">
                    Utilization Summary
                  </h6>
                  <div className="mt-4 space-y-4">
                    {[
                      ["Received CSR Funds", csrReceived || csrDonationAmount],
                      ["Allocated to Project", csrDonationAmount],
                      [
                        "In-Kind Contribution",
                        csrRows.length > 0 ? totalInKindValue : 0,
                      ],
                    ].map(([label, value]: any) => (
                      <div key={label}>
                        <div className="mb-1 flex items-center justify-between text-sm">
                          <span className="text-gray-600 dark:text-gray-300">
                            {label}
                          </span>
                          <span className="font-medium text-gray-800 dark:text-gray-100">
                            {fmtAmount(value)}
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-gray-100 dark:bg-gray-800">
                          <div
                            className="h-2 rounded-full bg-green-600"
                            style={{
                              width: `${Math.max(
                                8,
                                Math.round(
                                  (Number(value || 0) /
                                    Math.max(
                                      csrDonationAmount +
                                        (csrRows.length > 0
                                          ? totalInKindValue
                                          : 0),
                                      1,
                                    )) *
                                    100,
                                ),
                              )}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-lg border border-gray-200 p-4 dark:border-gray-700">
                  <h6 className="text-sm font-semibold text-gray-800 dark:text-gray-100">
                    Reporting Checklist
                  </h6>
                  <div className="mt-4 space-y-3">
                    {[
                      [
                        "MOU Signed",
                        formData.mou_details?.mou_signed
                          ? "Completed"
                          : "Pending",
                      ],
                      [
                        "80G Receipt",
                        receipts.length > 0 ? "Generated" : "Pending",
                      ],
                      [
                        "Impact Assessment",
                        formData.csr_details?.impact_assessment_required ||
                          "Not marked",
                      ],
                      [
                        "Reporting Frequency",
                        formData.mou_details?.reporting_frequency || "-",
                      ],
                    ].map(([label, value]) => (
                      <div
                        key={label}
                        className="flex items-center justify-between rounded-md bg-gray-50 px-3 py-2 text-sm dark:bg-gray-800"
                      >
                        <span className="text-gray-600 dark:text-gray-300">
                          {label}
                        </span>
                        <span className="font-medium text-gray-800 dark:text-gray-100">
                          {value}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </SectionCard>
      </div>
    );
  };

  return render();
};

export default ReceiptsReportsTab;
