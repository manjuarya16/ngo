import React, { useEffect } from "react";
import {
  Field,
  Input,
  Select,
  Textarea,
  SectionCard,
  SubTabs,
} from "../FormComponents";
import InKindItemModal from "./InKindItemModal";
import {
  PAYMENT_MODES,
  PAYMENT_STATUSES,
  YES_NO,
} from "../constants";
import type {
  Donation,
  DonationFormProps,
} from "@/interface/donationInterface";
import useBranchStore from "@/store/branchStore";
import { showErrorAlert } from "@/utils/swalAlert";
import useUserStore from "@/store/userStore";
import { validateDonationRow, validatePaymentFields } from "@/schemas/donationSchema";
import { clearDonationTabFields } from "../../donationBusinessLogic";

const DonationsPaymentsTab: React.FC<DonationFormProps> = (props) => {
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});

  const fe = fieldErrors;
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
    projectOptions,
    projectsLoading,
    dropdownsLoading,
    mergeOpts,
    addDonationRow,
    editingDonationIndex,
    setEditingDonationIndex,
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
    filteredInKindItems,
    consumableItems,
    nonConsumableItems,
    toggleSelectedItem,
    selectedCount,
    addSelectedItems,
    addRow,
    donationMasterHierarchy,
    masterName,
  } = props;

  const { branches, getBranches } = useBranchStore();
  const { users, fetchUsers } = useUserStore();

  useEffect(() => {
    if (!branches.length) getBranches();
    fetchUsers(1, 200);
  }, []);

  const handleAddDonationClick = () => {
    // Validate donation row fields via schema
    const rowErrors = validateDonationRow(formData);
    if (Object.keys(rowErrors).length > 0) {
      setFieldErrors(rowErrors);
      return;
    }
    if (!donorId) {
      showErrorAlert(
        "Donor Required",
        "Please select a donor before adding a donation.",
      );
      return;
    }
    if (!formData.donation_date) {
      showErrorAlert("Validation", "Donation Date is required.");
      return;
    }
    if (!formData.donation_category) {
      showErrorAlert("Validation", "Donation Category is required.");
      return;
    }
    if (isMonetaryDonation) {
      if (!formData.amount || Number(formData.amount) <= 0) {
        showErrorAlert(
          "Validation",
          "Amount must be greater than 0 for monetary donations.",
        );
        return;
      }
      if (!formData.payment_status) {
        setFieldErrors((prev) => ({ ...prev, payment_status: "Payment Status is required." }));
        showErrorAlert(
          "Validation",
          "Payment Status is required for monetary donations.",
        );
        return;
      }
      if (!formData.payment_mode) {
        showErrorAlert(
          "Validation",
          "Payment Method is required for monetary donations.",
        );
        return;
      }
      const paymentMode = String(formData.payment_mode || "").toLowerCase();
      const paymentErrors = validatePaymentFields(paymentMode, formData);
      if (Object.keys(paymentErrors).length > 0) {
        setFieldErrors(paymentErrors);
        return;
      }
    }
    if (formData.is_project_specific && !formData.restricted_project_id) {
      setFieldErrors((prev) => ({
        ...prev,
        restricted_project_id: "Please select a project.",
      }));
      showErrorAlert(
        "Validation",
        "Please select a project for this project-specific donation.",
      );
      return;
    }
    if (
      isInKindDonation &&
      (!formData.donation_items || formData.donation_items.length === 0)
    ) {
      showErrorAlert("Validation", "Please add at least one in-kind item.");
      return;
    }
    addDonationRow();
  };

  const clearFieldError = (name: string) =>
    setFieldErrors((prev) => { const n = { ...prev }; delete n[name]; return n; });

  const render = () => {
    const donations = formData.donations || [];
    const items = formData.donation_items || [];
    const payments = formData.payment_transactions || [];
    const paymentMode = String(formData.payment_mode || "").toLowerCase();
    const showUpi = paymentMode.includes("upi");
    const showCheque = paymentMode.includes("cheque");
    const showOnline = paymentMode.includes("online");
    const showBank =
      paymentMode.includes("neft") ||
      paymentMode.includes("rtgs") ||
      paymentMode.includes("bank");
    const showCash = paymentMode.includes("cash");
    const inKindValue = items.reduce(
      (sum: number, item: any) => sum + Number(item.estimated_value || 0),
      0,
    );
    const combinedDonationRows: { donation: any; payment: any }[] = donations
      .filter((donation: any) => !String(donation.donation_category || "").toLowerCase().includes("kind"))
      .map((donation: any) => ({
        donation,
        payment: payments.find((p: any) => p.donation_no === donation.donation_number) || {},
      }));

    // Project-specific consistency:
    // If there are existing donation entries or in-kind items, enforce that all items
    // in this donation follow the same project-specific mode.
    const hasExistingRows = donations.length > 0 || items.length > 0;
    const existingProjectRow = donations.find((d: any) => Boolean(d.is_project_specific));
    const isDonationProjectSpecific = Boolean(
      existingProjectRow ||
        (donations.length > 0 && donations.every((d: any) => Boolean(d.is_project_specific))),
    );
    const otherRowsExist =
      editingDonationIndex !== null
        ? donations.filter((_: any, i: number) => i !== editingDonationIndex).length > 0 || items.length > 0
        : hasExistingRows;

    const isProjectSpecificDisabled = isView || otherRowsExist;

    return (
      <div className="space-y-5">
        <InKindItemModal
          showItemsModal={showItemsModal}
          setShowItemsModal={setShowItemsModal}
          selectedItemsMap={selectedItemsMap}
          setSelectedItemsMap={setSelectedItemsMap}
          itemsFilter={itemsFilter}
          setItemsFilter={setItemsFilter}
          filteredInKindItems={filteredInKindItems}
          consumableItems={consumableItems}
          nonConsumableItems={nonConsumableItems}
          donationMasterHierarchy={donationMasterHierarchy}
          masterName={masterName}
          addRow={addRow}
          addedItems={formData.donation_items || []}
          setFormData={setFormData}
        />

        <div className="grid gap-4 md:grid-cols-4">
          {[
            {
              label: "Donation No",
              value: formData.receipt_no || "Auto",
              icon: "mgc_bill_line",
            },
            {
              label: "Category",
              value: formData.donation_category || "Select",
              icon: "mgc_grid_line",
            },
            {
              label: isInKindDonation ? "In-Kind Value" : "Amount",
              value: !formData.donation_category ? "-" : `${formData.currency || "INR"} ${Number(isInKindDonation ? inKindValue : formData.amount || 0).toLocaleString("en-IN")}`,
              icon: "mgc_currency_rupee_line",
            },
            {
              label: "Payment",
              value: formData.payment_status || "Draft",
              icon: "mgc_bank_card_line",
            },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-900"
            >
              <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-md bg-blue-50 text-blue-600 dark:bg-blue-900/20 dark:text-blue-300">
                <i className={`${stat.icon} text-lg`} />
              </div>
              <p className="text-xs font-medium uppercase text-gray-400">
                {stat.label}
              </p>
              <p className="mt-1 truncate text-sm font-semibold text-gray-800 dark:text-gray-100">
                {stat.value}
              </p>
            </div>
          ))}
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <Field label="Anonymous Donor">
            <select
              name="anonymous_donor"
              value={formData.anonymous_donor || "No"}
              onChange={(e) => {
                const val = e.target.value;
                setFormData((prev: any) => ({
                  ...prev,
                  anonymous_donor: val,
                }));
                if (val === "Yes") {
                  const anonDonor = (donors || []).find((d: any) => d.donor_name === "Anonymous Donor");
                  if (anonDonor) {
                    handleDonorSelect({
                      target: { value: String(anonDonor.id) },
                    } as any);
                  }
                } else {
                  const anonDonor = (donors || []).find((d: any) => d.donor_name === "Anonymous Donor");
                  if (anonDonor && String(donorId) === String(anonDonor.id)) {
                    handleDonorSelect({
                      target: { value: "" },
                    } as any);
                  }
                }
              }}
              disabled={isView || window.location.pathname.includes("/edit/")}
              className="form-select w-full text-sm"
            >
              <option value="No">No</option>
              <option value="Yes">Yes</option>
            </select>
          </Field>
          <Field label="Donor" required error={errors.donor_name}>
            <select
              name="donor"
              value={donorId || ""}
              onChange={handleDonorSelect}
              disabled={
                isView ||
                loading ||
                window.location.pathname.includes("/edit/") ||
                formData.anonymous_donor === "Yes"
              }
              className="form-select w-full text-sm"
            >
              <option value="">Select a donor</option>
              {(donors || []).map((donor: any) => (
                <option key={donor.id} value={String(donor.id)}>
                  {donor.donor_name || `Donor ${donor.id}`}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Branch">
            <select
              name="branch_id"
              value={formData.branch_id || ""}
              onChange={handleChange}
              disabled={isView}
              className="form-select w-full text-sm"
            >
              <option value="">Select a branch</option>
              {(branches || []).map((b: any) => (
                <option key={b.id} value={String(b.id)}>
                  {b.name || `Branch ${b.id}`}
                </option>
              ))}
            </select>
          </Field>
        </div>

        {donorId && (() => {
          const selectedDonor = (donors || []).find((d: any) => String(d.id) === String(donorId));
          if (!selectedDonor) return null;
          return (
            <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200 dark:border-slate-700/50 -mt-1 shadow-sm">
              <h5 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-3 flex items-center gap-2">
                <i className="mgc_user_3_line text-sm" /> Donor Details
              </h5>
              <div className="grid gap-4 md:grid-cols-4 text-sm">
                <div>
                  <span className="text-gray-400 dark:text-gray-500 block text-xs mb-0.5">Donor Name</span>
                  <span className="font-semibold text-gray-800 dark:text-gray-200">{selectedDonor.donor_name || "N/A"}</span>
                </div>
                <div>
                  <span className="text-gray-400 dark:text-gray-500 block text-xs mb-0.5">Email</span>
                  <span className="font-medium text-gray-700 dark:text-gray-300">{selectedDonor.email || "N/A"}</span>
                </div>
                <div>
                  <span className="text-gray-400 dark:text-gray-500 block text-xs mb-0.5">Mobile</span>
                  <span className="font-medium text-gray-700 dark:text-gray-300">{selectedDonor.mobile || "N/A"}</span>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Dynamic Donation Form Box */}
        <div className="rounded-lg border border-gray-200 bg-gray-50/50 p-4 dark:border-gray-700 dark:bg-gray-800/30">
          <div className="mb-4 flex items-center justify-between">
            <h6 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              {editingDonationIndex !== null
                ? "Edit Donation Entry"
                : "Add Donation Entry"}
            </h6>
            <div className="flex items-center gap-2">
              {editingDonationIndex !== null && (
                <button
                  type="button"
                  onClick={() => {
                    setFormData(clearDonationTabFields(formData));
                    setEditingDonationIndex(null);
                  }}
                  className="inline-flex items-center gap-1 rounded bg-gray-200 px-2.5 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-200"
                >
                  <i className="mgc_close_line text-sm" />
                  Cancel Edit
                </button>
              )}
              <button
                type="button"
                onClick={handleAddDonationClick}
                disabled={isView}
                className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white shadow-sm hover:bg-blue-700 disabled:opacity-50"
              >
                <i className="mgc_add_line text-sm" />
                {editingDonationIndex !== null ? "Update Entry" : "+ Save"}
              </button>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <Field label="Donation No / Receipt No" error={errors.receipt_no}>
              <Input
                name="receipt_no"
                value={formData.receipt_no}
                onChange={handleChange}
                placeholder="DON-TXN-2025-0102"
                disabled={true}
              />
            </Field>
            <Field label="Donation Date" required error={errors.donation_date}>
              <Input
                name="donation_date"
                type="date"
                value={formData.donation_date}
                onChange={handleChange}
                disabled={isView}
                max={new Date().toISOString().slice(0, 10)}
              />
            </Field>
            <Field
              label="Donation Category"
              required
              error={errors.donation_category}
            >
              <Select
                name="donation_category"
                value={formData.donation_category}
                onChange={handleChange}
                options={donationCategoryOptions}
                placeholder="Select category"
                disabled={isView || dropdownsLoading || editingDonationIndex !== null}
              />
            </Field>

            <Field label="Donation Type">
              <Select
                name="donation_type"
                value={formData.donation_type}
                onChange={handleChange}
                options={donationTypeOptions}
                placeholder="Select type"
                disabled={isView || dropdownsLoading || editingDonationIndex !== null}
              />
            </Field>
            <Field label="Purpose / Fund Designation" error={fe.purpose}>
              <Input
                name="purpose"
                value={formData.purpose}
                onChange={(e: any) => { clearFieldError("purpose"); handleChange(e); }}
                placeholder="Purpose"
                disabled={isView}
              />
            </Field>
            <Field label="Financial Year" error={fe.financial_year}>
              <Input
                name="financial_year"
                value={formData.financial_year}
                onChange={(e: any) => { clearFieldError("financial_year"); handleChange(e); }}
                placeholder="2024-25"
                disabled={isView}
              />
            </Field>

            <Field label="Is Project Specific">
              <label
                className={`inline-flex min-h-[38px] items-center gap-2 rounded-md border border-gray-200 px-3 text-sm text-gray-700 dark:border-gray-700 dark:text-gray-200 ${
                  isProjectSpecificDisabled ? "opacity-75 cursor-not-allowed bg-gray-50 dark:bg-gray-800" : ""
                }`}
                title={
                  otherRowsExist
                    ? isDonationProjectSpecific
                      ? "This donation is restricted to a project. All entries must be project-specific."
                      : "This donation is general. All entries must be non-project-specific."
                    : undefined
                }
              >
                <input
                  type="checkbox"
                  checked={Boolean(formData.is_project_specific)}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setFormData((prev: any) => ({
                      ...prev,
                      is_project_specific: checked,
                      restricted_project_id: checked
                        ? prev.restricted_project_id || ""
                        : "",
                      restricted_project_name: checked
                        ? prev.restricted_project_name || ""
                        : "",
                      project_linked: checked ? prev.project_linked || "" : "",
                    }));
                    clearFieldError("restricted_project_id");
                  }}
                  disabled={isProjectSpecificDisabled}
                  className="form-checkbox rounded border-gray-300 text-blue-600"
                />
                <span>Restrict to project</span>
              </label>
            </Field>

            {(formData.is_project_specific ||
              formData.restricted_project_id) && (
              <Field
                label="Project"
                required
                error={fe.restricted_project_id}
              >
                <select
                  name="restricted_project_id"
                  value={formData.restricted_project_id || ""}
                  onChange={(e) => {
                    const selected = (projectOptions || []).find(
                      (project: any) => project.value === e.target.value,
                    );
                    setFormData((prev: any) => ({
                      ...prev,
                      restricted_project_id: e.target.value,
                      restricted_project_name: selected?.label || "",
                      project_linked: selected?.label || "",
                      is_project_specific: Boolean(e.target.value),
                    }));
                    clearFieldError("restricted_project_id");
                  }}
                  disabled={isView || projectsLoading || (otherRowsExist && isDonationProjectSpecific)}
                  className="form-select w-full text-sm"
                >
                  <option value="">Select project</option>
                  {(projectOptions || []).map((project: any) => (
                    <option key={project.value} value={project.value}>
                      {project.label}
                    </option>
                  ))}
                </select>
              </Field>
            )}

            {!isInKindDonation && (
              <Field
                label="Payment Status"
                required={isMonetaryDonation}
                error={errors.payment_status || fe.payment_status}
              >
                <Select
                  name="payment_status"
                  value={formData.payment_status}
                  onChange={(e: any) => {
                    clearFieldError("payment_status");
                    handleChange(e);
                  }}
                  options={PAYMENT_STATUSES}
                  placeholder="Select status"
                  disabled={isView}
                />
              </Field>
            )}

            <Field label="80G Applicable">
              <Select
                name="is_80g_applicable"
                value={formData.is_80g_applicable}
                onChange={handleChange}
                options={YES_NO}
                disabled={isView}
              />
            </Field>
            <Field label="Tax Exemption Ref" error={fe.tax_exemption_ref}>
              <Input
                name="tax_exemption_ref"
                value={formData.tax_exemption_ref}
                onChange={(e: any) => { clearFieldError("tax_exemption_ref"); handleChange(e); }}
                placeholder="Section 80G ref no"
                disabled={isView}
              />
            </Field>
            <Field label="FCRA Donation">
              <Select
                name="is_fcra_donation"
                value={formData.is_fcra_donation}
                onChange={handleChange}
                options={YES_NO}
                disabled={isView}
              />
            </Field>
            <Field label="Recorded By">
              <select
                name="recorded_by"
                value={formData.recorded_by || ""}
                onChange={handleChange}
                disabled={isView}
                className="form-select w-full text-sm"
              >
                <option value="">Select user</option>
                {(users || []).filter((user: any) => Number(user.role_id) !== 10 && (user.status === true || Number(user.status) === 1)).map((user: any) => (
                  <option key={user.id} value={user.name || user.email}>
                    {user.name || user.email}
                  </option>
                ))}
              </select>
            </Field>
            <div className="md:col-span-2">
              <Field label="Notes" error={fe.notes}>
                <Textarea
                  name="notes"
                  value={formData.notes}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => { clearFieldError("notes"); handleChange(e); }}
                  placeholder="Any remarks about this donation"
                  rows={2}
                />
              </Field>
            </div>
          </div>

          {formData.donation_category && !isInKindDonation && (
            <div className="mt-5 rounded-lg border border-gray-200 bg-gray-50/60 p-4 dark:border-gray-700 dark:bg-gray-800/30">
              <p className="mb-3 text-sm font-semibold text-gray-700 dark:text-gray-200">
                Payment Info
              </p>
              <div className="grid gap-4 md:grid-cols-3">
                <Field label="Payment Method" required={isMonetaryDonation} error={errors.payment_mode}>
                  <Select
                    name="payment_mode"
                    value={formData.payment_mode}
                    onChange={handleChange}
                    options={mergeOpts(PAYMENT_MODES, "payment_mode")}
                    placeholder="Select method"
                    disabled={isView}
                  />
                </Field>



                {showUpi && (
                  <>
                    <Field label="UPI ID" error={fe.upi_id}>
                      <Input
                        name="upi_id"
                        value={formData.upi_id}
                        onChange={(e: any) => { clearFieldError("upi_id"); handleChange(e); }}
                        placeholder="donor@upi"
                        disabled={isView}
                      />
                    </Field>
                    <Field label="Account Holder Name" required error={fe.account_holder_name}>
                      <Input
                        name="account_holder_name"
                        value={formData.account_holder_name}
                        onChange={(e: any) => { clearFieldError("account_holder_name"); handleChange(e); }}
                        placeholder="Account holder name"
                        disabled={isView}
                      />
                    </Field>
                    <Field label="Transaction ID / UTR" required error={fe.transaction_ref}>
                      <Input
                        name="transaction_ref"
                        value={formData.transaction_ref}
                        onChange={(e: any) => { clearFieldError("transaction_ref"); handleChange(e); }}
                        placeholder="UPI transaction ID / UTR"
                        disabled={isView}
                      />
                    </Field>
                    <Field label="Payment Date" required>
                      <Input
                        name="payment_date"
                        type="date"
                        value={formData.payment_date}
                        onChange={handleChange}
                        disabled={isView}
                      />
                    </Field>
                  </>
                )}

                {showBank && (
                  <>
                    <Field label="Bank Name" required error={fe.bank_name}>
                      <Input
                        name="bank_name"
                        value={formData.bank_name}
                        onChange={(e: any) => { clearFieldError("bank_name"); handleChange(e); }}
                        placeholder="Bank name"
                        disabled={isView}
                      />
                    </Field>
                    <Field label="Account Number" required error={fe.account_number}>
                      <Input
                        name="account_number"
                        value={formData.account_number}
                        onChange={(e: any) => { clearFieldError("account_number"); handleChange(e); }}
                        placeholder="Account number"
                        disabled={isView}
                      />
                    </Field>
                    <Field label="Account Holder Name" required error={fe.account_holder_name}>
                      <Input
                        name="account_holder_name"
                        value={formData.account_holder_name}
                        onChange={(e: any) => { clearFieldError("account_holder_name"); handleChange(e); }}
                        placeholder="Account holder name"
                        disabled={isView}
                      />
                    </Field>
                    <Field label="IFSC Code" required error={fe.ifsc_code}>
                      <Input
                        name="ifsc_code"
                        value={formData.ifsc_code}
                        onChange={(e: any) => { clearFieldError("ifsc_code"); handleChange(e); }}
                        placeholder="IFSC code"
                        disabled={isView}
                      />
                    </Field>
                    <Field label="Transaction ID / UTR" required error={fe.transaction_ref}>
                      <Input
                        name="transaction_ref"
                        value={formData.transaction_ref}
                        onChange={(e: any) => { clearFieldError("transaction_ref"); handleChange(e); }}
                        placeholder="Bank transaction ID / UTR"
                        disabled={isView}
                      />
                    </Field>
                    <Field label="Payment Date" required>
                      <Input
                        name="payment_date"
                        type="date"
                        value={formData.payment_date}
                        onChange={handleChange}
                        disabled={isView}
                      />
                    </Field>
                  </>
                )}

                {showOnline && (
                  <>
                    <Field label="Gateway Name" error={fe.gateway_name}>
                      <Input
                        name="gateway_name"
                        value={formData.gateway_name}
                        onChange={(e: any) => { clearFieldError("gateway_name"); handleChange(e); }}
                        placeholder="Gateway name"
                        disabled={isView}
                      />
                    </Field>
                    <Field label="Transaction ID" required error={fe.transaction_ref}>
                      <Input
                        name="transaction_ref"
                        value={formData.transaction_ref}
                        onChange={(e: any) => { clearFieldError("transaction_ref"); handleChange(e); }}
                        placeholder="Gateway transaction ID"
                        disabled={isView}
                      />
                    </Field>
                    <Field label="Reference Number">
                      <Input
                        name="reference_number"
                        value={formData.reference_number}
                        onChange={handleChange}
                        placeholder="Reference number"
                        disabled={isView}
                      />
                    </Field>
                    <Field label="Payment Date" required>
                      <Input
                        name="payment_date"
                        type="date"
                        value={formData.payment_date}
                        onChange={handleChange}
                        disabled={isView}
                      />
                    </Field>
                  </>
                )}

                {showCheque && (
                  <>
                    <Field label="Bank Name" required error={fe.bank_name}>
                      <Input
                        name="bank_name"
                        value={formData.bank_name}
                        onChange={(e: any) => { clearFieldError("bank_name"); handleChange(e); }}
                        placeholder="Bank name"
                        disabled={isView}
                      />
                    </Field>
                    <Field label="Account Holder Name" required error={fe.account_holder_name}>
                      <Input
                        name="account_holder_name"
                        value={formData.account_holder_name}
                        onChange={(e: any) => { clearFieldError("account_holder_name"); handleChange(e); }}
                        placeholder="Account holder name"
                        disabled={isView}
                      />
                    </Field>
                    <Field label="Account Number" required error={fe.account_number}>
                      <Input
                        name="account_number"
                        value={formData.account_number}
                        onChange={(e: any) => { clearFieldError("account_number"); handleChange(e); }}
                        placeholder="Account number"
                        disabled={isView}
                      />
                    </Field>
                    <Field label="Cheque Number" required error={fe.cheque_number}>
                      <Input
                        name="cheque_number"
                        value={formData.cheque_number}
                        onChange={(e: any) => { clearFieldError("cheque_number"); handleChange(e); }}
                        placeholder="Cheque number"
                        disabled={isView}
                      />
                    </Field>
                    <Field label="Cheque Date" required>
                      <Input
                        name="cheque_date"
                        type="date"
                        value={formData.cheque_date}
                        onChange={handleChange}
                        disabled={isView}
                      />
                    </Field>
                    <Field label="Branch Name" required error={fe.branch_name}>
                      <Input
                        name="branch_name"
                        value={formData.branch_name}
                        onChange={(e: any) => { clearFieldError("branch_name"); handleChange(e); }}
                        placeholder="Branch name"
                        disabled={isView}
                      />
                    </Field>
                    <Field label="Clearance Status">
                      <Select
                        name="clearance_status"
                        value={formData.clearance_status}
                        onChange={handleChange}
                        options={[
                          "Pending",
                          "Cleared",
                          "Bounced",
                          "Cancelled",
                        ].map((v) => ({ label: v, value: v }))}
                        placeholder="Select status"
                        disabled={isView}
                      />
                    </Field>
                    <Field label="Payment Date" required>
                      <Input
                        name="payment_date"
                        type="date"
                        value={formData.payment_date}
                        onChange={handleChange}
                        disabled={isView}
                      />
                    </Field>
                  </>
                )}

                {formData.payment_mode && (
                  <Field label="Payment Amount" required error={errors.amount}>
                    <Input
                      name="amount"
                      type="text"
                      value={formData.amount === undefined || formData.amount === null ? "" : String(formData.amount)}
                      onChange={(e: any) => {
                        const val = e.target.value.replace(/[^0-9.]/g, "");
                        setFormData((p: any) => ({
                          ...p,
                          amount: val === "" ? undefined : Number(val),
                        }));
                      }}
                      placeholder="0.00"
                      disabled={isView}
                    />
                  </Field>
                )}
              </div>
            </div>
          )}

          {isInKindDonation && (
            <div className="mt-5 rounded-lg border border-blue-100 bg-blue-50/60 p-4 dark:border-blue-900/40 dark:bg-blue-900/10">
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div>
                  <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">
                    In-Kind Items
                  </p>
                  {errors.donation_items && (
                    <p className="mt-1 text-xs text-red-500">
                      {errors.donation_items}
                    </p>
                  )}
                </div>
                {!isView && (
                  <button
                    type="button"
                    onClick={() => setShowItemsModal(true)}
                    className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                  >
                    <i className="mgc_add_line" /> Add Item
                  </button>
                )}
              </div>
            </div>
          )}

          {!isView && (
            <div className="mt-4 flex items-center gap-3">
              <button
                type="button"
                onClick={handleAddDonationClick}
                className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                <i
                  className={
                    editingDonationIndex === null
                      ? "mgc_save_line"
                      : "mgc_edit_line"
                  }
                />{" "}
                {editingDonationIndex === null ? "Save" : "Update Row"}
              </button>
              {editingDonationIndex !== null && (
                <button
                  type="button"
                  onClick={() => {
                    props.setEditingDonationIndex(null);
                    setFormData((prev: any) => clearDonationTabFields(prev));
                    setFieldErrors({});
                  }}
                  className="inline-flex items-center gap-2 rounded-md bg-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-300"
                >
                  Cancel
                </button>
              )}
            </div>
          )}
        </div>

        <SectionCard title="In-Kind Item Listing">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                <tr>
                  {[
                    "Item",
                    "Category Path",
                    "Qty",
                    "Unit",
                    "Estimated Value",
                    ...(isView ? [] : ["Actions"]),
                  ].map((header) => (
                    <th key={header} className="px-3 py-2 text-left">
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {items.length > 0 ? (
                  items.map((item: any, index: number) => (
                    <tr
                      key={`${item.item_name}-${index}`}
                      className="hover:bg-gray-50 dark:hover:bg-gray-800/60"
                    >
                      <td className="px-3 py-2">
                        <span className="inline-flex items-center gap-2 font-medium text-gray-800 dark:text-gray-100">
                          <i className="mgc_package_line text-blue-500" />
                          {item.item_name || "-"}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-gray-500">
                        {item.donation_category || "-"}
                      </td>
                      <td className="px-3 py-2">{item.quantity || "-"}</td>
                      <td className="px-3 py-2">{item.unit || "-"}</td>
                      <td className="px-3 py-2 font-medium">
                        {item.estimated_value
                          ? `${formData.currency || "INR"} ${Number(item.estimated_value).toLocaleString("en-IN")}`
                          : "-"}
                      </td>
                      {!isView && (
                        <td className="px-3 py-2">
                          <button
                            type="button"
                            onClick={() => removeRow("donation_items", index)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-red-500 hover:bg-red-50"
                            title="Remove item"
                          >
                            <i className="mgc_delete_line" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={isView ? 5 : 6}
                      className="py-8 text-center text-gray-400"
                    >
                      No in-kind items added
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </SectionCard>

        <SectionCard title="Monetary Listing">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                <tr>
                  {[
                    "#",
                    "Donation No",
                    "Date",
                    "Category / Type",
                    "Project",
                    "Purpose",
                    "Amount",
                    "Payment Method",
                    "Reference / Bank",
                    "Status",
                    "80G / FCRA",
                    ...(isView ? [] : ["Actions"]),
                  ].map((header) => (
                    <th key={header} className="px-3 py-2 text-left">
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {combinedDonationRows.length > 0 ? (
                  combinedDonationRows.map(({ donation, payment }, index) => {
                    const amount = donation.amount || payment.amount;
                    // Read status from donation.status first (set when row was saved), fallback to payment
                    const status = donation.status || payment.payment_status || "";
                    // Read payment_method: saved in donation.payment_method when row was added
                    const paymentMethod = donation.payment_method || payment.payment_method || payment.payment_mode || "";
                    // Only lock (prevent edit/delete) when fully received
                    const isLocked = status.toLowerCase() === "received";
                    const reference =
                      payment.transaction_ref ||
                      payment.cheque_number ||
                      payment.bank_name;

                    return (
                      <tr
                        key={`${donation.donation_number || payment.donation_no || "donation"}-${index}`}
                        className="hover:bg-gray-50 dark:hover:bg-gray-800/60"
                      >
                        <td className="px-3 py-2 text-gray-500">{index + 1}</td>
                        <td className="px-3 py-2 font-medium text-blue-600">
                          {donation.donation_number || payment.donation_no || "-"}
                        </td>
                        <td className="px-3 py-2">
                          {donation.donation_date || payment.transaction_date || "-"}
                        </td>
                        <td className="px-3 py-2">
                          {donation.donation_category || donation.donation_type || "-"}
                        </td>
                        <td className="px-3 py-2">
                          {donation.restricted_project_name ||
                            donation.project_linked ||
                            "-"}
                        </td>
                        <td className="px-3 py-2">{donation.purpose || "-"}</td>
                        <td className="px-3 py-2 font-medium">
                          {amount ? `${formData.currency || "INR"} ${Number(amount).toLocaleString("en-IN")}` : "-"}
                        </td>
                        <td className="px-3 py-2">
                          {paymentMethod || "—"}
                        </td>
                        <td className="px-3 py-2">{reference || "-"}</td>
                        <td className="px-3 py-2">
                          <span className={`inline-flex rounded-full px-2 py-0.5 text-xs ${statusColor[status] || "bg-gray-100 text-gray-600"}`}>
                            {status || "Draft"}
                          </span>
                        </td>
                        <td className="px-3 py-2">
                          {donation.is_80g_applicable || "No"} / {donation.is_fcra_donation || "No"}
                        </td>
                        {!isView && (
                          <td className="px-3 py-2">
                            <div className="flex items-center gap-1">
                              {isLocked ? (
                                <span
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-md text-gray-300 cursor-not-allowed"
                                  title={`Cannot edit — status is ${status}`}
                                >
                                  <i className="mgc_lock_line text-base" />
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => editDonationPaymentRow(index)}
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-md text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20"
                                  title="Edit donation"
                                >
                                  <i className="mgc_edit_line text-base" />
                                </button>
                              )}
                              {isLocked ? (
                                <span
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-md text-gray-300 cursor-not-allowed"
                                  title={`Cannot delete — status is ${status}`}
                                >
                                  <i className="mgc_delete_line text-base" />
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => removeDonationPaymentRow(index)}
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-md text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
                                  title="Delete donation"
                                >
                                  <i className="mgc_delete_line text-base" />
                                </button>
                              )}
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td
                      colSpan={isView ? 11 : 12}
                      className="py-8 text-center text-gray-400"
                    >
                      No monetary donations added
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </SectionCard>
      </div>
    );
  };

  return render();
};

export default DonationsPaymentsTab;
