import React from "react";
import { showErrorAlert } from "@/utils/swalAlert";
import { validateBankAccountDraft } from "@/schemas/donorSchema";
import { Field, Input, Select, Textarea, SectionCard } from "../FormComponents";
import {
  ACCOUNT_TYPES,
  COMM_PREFS,
  DOCUMENT_TYPES,
  SCHEDULE_VII,
  STATUSES_GENERAL,
  YES_NO,
  emptyBankDraft,
  emptyDocumentDraft,
  hasBankDraftValue,
  isImageFile,
} from "../constants";
import type { Donation, Props } from "@/interface/donationInterface";
const R = () => <span className="text-red-500"> *</span>;

const BankFinancialTab: React.FC<Props> = (props) => {
  const {
    formData,
    setFormData,
    errors,
    isView,
    handleChange,
    handleNestedChange,
    mergeOpts,
    selectedStateId,
    handleStateSelect,
    states,
    handleCitySelect,
    cities,
    bankDraft,
    setBankDraft,
    editingBankIndex,
    setEditingBankIndex,
    documentDraft,
    setDocumentDraft,
    editingDocumentIndex,
    setEditingDocumentIndex,
    setErrors,
  } = props;

  const render = () => {
    const accounts = formData.bank_details?.bank_accounts || [];
    const updateBankDraft = (
      e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
    ) => {
      const { name, value, type } = e.target;
      const nextValue =
        type === "checkbox" ? (e.target as HTMLInputElement).checked : value;
      setBankDraft((prev: any) => ({ ...prev, [name]: nextValue }));
      if (setErrors && errors && errors[name]) {
        setErrors((prev: any) => {
          const next = { ...prev };
          delete next[name];
          return next;
        });
      }
    };

    const clearBankDraftErrors = () => {
      if (!setErrors) return;
      setErrors((prev: any) => {
        const next = { ...prev };
        [
          "bank_name",
          "branch",
          "account_holder_name",
          "account_number",
          "ifsc_code",
          "account_type",
        ].forEach((key) => delete next[key]);
        return next;
      });
    };

    const saveBankAccount = () => {
      const { valid, errors: draftErrors } = validateBankAccountDraft(bankDraft);
      if (!valid) {
        if (setErrors) {
          setErrors((prev: any) => ({ ...prev, ...draftErrors }));
        }
        const firstMsg = Object.values(draftErrors)[0] || "Please fill all required fields correctly.";
        showErrorAlert("Bank Details", firstMsg);
        return;
      }

      const nextAccount = {
        ...emptyBankDraft(),
        ...bankDraft,
        primary:
          Boolean(bankDraft.primary) ||
          (accounts.length === 0 && editingBankIndex === null),
      };

      const nextAccounts =
        editingBankIndex === null
          ? [...accounts, nextAccount]
          : accounts.map((account: any, index: number) =>
              index === editingBankIndex ? nextAccount : account,
            );
      const primaryIndex =
        editingBankIndex === null ? nextAccounts.length - 1 : editingBankIndex;
      const singlePrimaryAccounts = nextAccount.primary
        ? nextAccounts.map((account: any, index: number) => ({
            ...account,
            primary: index === primaryIndex,
          }))
        : nextAccounts;

      const hasPrimary = singlePrimaryAccounts.some(
        (account: any) => account.primary,
      );
      // Only force a primary account when adding the very first bank account.
      // When editing, respect the user's explicit choice (allow no primary).
      const normalizedAccounts =
        !hasPrimary && accounts.length === 0
          ? singlePrimaryAccounts.map((account: any, index: number) => ({
              ...account,
              primary: index === 0,
            }))
          : singlePrimaryAccounts;

      setFormData((prev: any) => ({
        ...prev,
        bank_details: {
          ...(prev.bank_details || {}),
          bank_accounts: normalizedAccounts,
        },
      }));
      setBankDraft(emptyBankDraft());
      setEditingBankIndex(null);
    };

    const editBankAccount = (index: number) => {
      setBankDraft({ ...emptyBankDraft(), ...accounts[index] });
      setEditingBankIndex(index);
    };

    const deleteBankAccount = (index: number) => {
      const nextAccounts = accounts
        .filter((_: any, accountIndex: number) => accountIndex !== index)
        .map((account: any, accountIndex: number, list: any[]) => ({
          ...account,
          primary:
            account.primary ||
            (!list.some((item: any) => item.primary) && accountIndex === 0),
        }));

      setFormData((prev: any) => ({
        ...prev,
        bank_details: {
          ...(prev.bank_details || {}),
          bank_accounts: nextAccounts,
        },
      }));

      if (editingBankIndex === index) {
        setBankDraft(emptyBankDraft());
        setEditingBankIndex(null);
      }
    };

    return (
      <SectionCard title="Bank & Financial Details">
        {!isView && (
          <>
            <h6 className="text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider mb-4">
              Bank Account Information
            </h6>
            <div className="grid md:grid-cols-3 gap-4 mb-6">
              <Field
                label={
                  <>
                    Bank Name
                    <R />
                  </>
                }
                error={errors.bank_name}
              >
                <Input
                  name="bank_name"
                  value={bankDraft.bank_name}
                  onChange={updateBankDraft}
                  placeholder="HDFC Bank"
                />
              </Field>
              <Field
                label={
                  <>
                    Branch Name
                    <R />
                  </>
                }
                error={errors.branch}
              >
                <Input
                  name="branch"
                  value={bankDraft.branch}
                  onChange={updateBankDraft}
                  placeholder="Main Branch"
                />
              </Field>
              <Field
                label={
                  <>
                    Account Holder Name
                    <R />
                  </>
                }
                error={errors.account_holder_name}
              >
                <Input
                  name="account_holder_name"
                  value={bankDraft.account_holder_name}
                  onChange={updateBankDraft}
                  placeholder="Donor Account Holder Name"
                />
              </Field>
              <Field
                label={
                  <>
                    Account Number
                    <R />
                  </>
                }
                error={errors.account_number}
              >
                <Input
                  name="account_number"
                  value={bankDraft.account_number}
                  onChange={(e) => {
                    // Strip any non-digit characters on input
                    const digitsOnly = e.target.value.replace(/[^0-9]/g, "");
                    setBankDraft((prev: any) => ({ ...prev, account_number: digitsOnly }));
                    if (setErrors && errors?.account_number) {
                      setErrors((prev: any) => {
                        const next = { ...prev };
                        delete next.account_number;
                        return next;
                      });
                    }
                  }}
                  placeholder="50100234234234"
                  className="font-mono"
                />
              </Field>
              <Field
                label={
                  <>
                    IFSC Code
                    <R />
                  </>
                }
                error={errors.ifsc_code}
              >
                <Input
                  name="ifsc_code"
                  value={bankDraft.ifsc_code}
                  onChange={updateBankDraft}
                  placeholder="HDFC0000001"
                />
              </Field>
              <Field
                label={
                  <>
                    Account Type
                    <R />
                  </>
                }
                error={errors.account_type}
              >
                <Select
                  name="account_type"
                  value={bankDraft.account_type}
                  onChange={updateBankDraft}
                  options={ACCOUNT_TYPES}
                />
              </Field>
              <Field label="UPI ID">
                <Input
                  name="upi_id"
                  value={bankDraft.upi_id}
                  onChange={updateBankDraft}
                  placeholder="donor@okaxis"
                />
              </Field>
              <div className="mb-4 flex items-end">
                <label className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                  <input
                    type="checkbox"
                    name="primary"
                    checked={Boolean(bankDraft.primary)}
                    onChange={updateBankDraft}
                    className="form-checkbox rounded text-primary"
                  />
                  Primary Account
                </label>
              </div>
            </div>
          </>
        )}

        <div
          className={`flex justify-between items-center mb-4 ${isView ? "" : "pt-4 border-t border-gray-200 dark:border-gray-700"}`}
        >
          <h6 className="text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            Saved Bank Accounts
          </h6>
          {!isView && (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={saveBankAccount}
                disabled={!hasBankDraftValue(bankDraft)}
                className="btn btn-sm bg-primary text-white text-xs disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {editingBankIndex === null ? "Save Account" : "Update Account"}
              </button>
              {editingBankIndex !== null && (
                <button
                  type="button"
                  onClick={() => {
                    setBankDraft(emptyBankDraft());
                    setEditingBankIndex(null);
                  }}
                  className="btn btn-sm border border-gray-300 text-gray-700 text-xs"
                >
                  Cancel
                </button>
              )}
            </div>
          )}
        </div>

        {accounts.length === 0 ? (
          <p className="text-sm text-gray-400 italic text-center py-4">
            No bank accounts saved yet
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm divide-y divide-gray-200 dark:divide-gray-700">
              <thead>
                <tr>
                  {[
                    "Bank Name",
                    "Branch",
                    "Account No",
                    "IFSC Code",
                    "Type",
                    "UPI ID",
                    "Primary",
                    "Action",
                  ].map((h) => (
                    <th
                      key={h}
                      className="px-3 py-2 text-left font-medium text-gray-500"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {accounts.map((row: any, i: number) => (
                  <tr key={i}>
                    <td className="p-2 font-medium text-gray-700 dark:text-gray-200">
                      {row.bank_name || "-"}
                    </td>
                    <td className="p-2">{row.branch || "-"}</td>
                    <td className="p-2">{row.account_number || "-"}</td>
                    <td className="p-2">{row.ifsc_code || "-"}</td>
                    <td className="p-2">{row.account_type || "-"}</td>
                    <td className="p-2">{row.upi_id || "-"}</td>
                    <td className="p-2">
                      {row.primary ? (
                        <span className="badge bg-success/10 text-success">
                          Yes
                        </span>
                      ) : (
                        "No"
                      )}
                    </td>
                    <td className="p-2">
                      {!isView && (
                        <div className="flex items-center justify-center gap-3">
                          <button
                            type="button"
                            onClick={() => editBankAccount(i)}
                            className="text-primary hover:text-primary-700"
                            title="Edit account"
                          >
                            <i className="mgc_edit_line text-base" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteBankAccount(i)}
                            className="text-red-500 hover:text-red-700"
                            title="Delete account"
                          >
                            <i className="mgc_delete_line text-base" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    );
  };

  return render();
};

export default BankFinancialTab;
