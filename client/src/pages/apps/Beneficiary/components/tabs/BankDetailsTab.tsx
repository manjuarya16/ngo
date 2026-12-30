import React, { useState, useEffect } from "react";
import {
  dropdownService,
  DropdownOption,
} from "../../services/dropdownService";
import {
  BankDetailsTabProps,
  BankDetail,
} from "@/interface/beneficiaryInterface";
import {
  getFirstValidationMessage,
  validateBankDetailForm,
} from "../../validation";
import { showWarningAlert } from "@/utils/swalAlert";

const BankDetailsTab: React.FC<BankDetailsTabProps> = ({
  items,
  onAddBankDetail,
  onUpdateBankDetail,
  onDeleteBankDetail,
}) => {
  const [formData, setFormData] = useState<BankDetail>({
    account_type: null,
    account_number: "",
    bank_name: "",
    branch_name: "",
    ifsc_code: "",
  });
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [accountTypes, setAccountTypes] = useState<DropdownOption[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    loadDropdowns();
  }, []);

  const loadDropdowns = async () => {
    try {
      const typesList =
        await dropdownService.getDropdownsByCategory("Account Type");
      setAccountTypes(typesList);
    } catch (error) {
      console.error("Error loading account types:", error);
    }
  };

  const resetForm = () => {
    setFormData({
      account_type: null,
      account_number: "",
      bank_name: "",
      branch_name: "",
      ifsc_code: "",
    });
    setEditingIndex(null);
    setErrors({});
  };

  const handleAddOrUpdate = () => {
    const validation = validateBankDetailForm(formData);
    if (!validation.isValid) {
      setErrors(validation.errors);
      showWarningAlert(
        "Validation Required",
        getFirstValidationMessage(validation.errors),
      );
      return;
    }

    if (editingIndex !== null) {
      onUpdateBankDetail(editingIndex, formData);
    } else {
      onAddBankDetail(formData);
    }
    resetForm();
  };

  const handleEdit = (index: number) => {
    setFormData(items[index]);
    setEditingIndex(index);
    setErrors({});
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
        <h3 className="font-semibold mb-4">
          {editingIndex !== null ? "Edit Bank Detail" : "Add Bank Detail"}
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium mb-1">
              Account Type <span className="text-red-500 ms-1">*</span>
            </label>
            <select
              className={`form-input w-full ${errors.account_type ? "border-red-500" : ""}`}
              value={formData.account_type || ""}
              onChange={(e) => {
                setFormData({ ...formData, account_type: Number(e.target.value) || null });
                setErrors((prev) => ({ ...prev, account_type: "" }));
              }}
            >
              <option value="">Select Account Type</option>
              {accountTypes.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.label}
                </option>
              ))}
            </select>
            {errors.account_type && (
              <p className="text-red-500 text-sm mt-1">{errors.account_type}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Account Number <span className="text-red-500 ms-1">*</span>
            </label>
            <input
              type="text"
              className={`form-input w-full ${errors.account_number ? "border-red-500" : ""}`}
              value={formData.account_number || ""}
              onChange={(e) => {
                const val = e.target.value.replace(/\D/g, "").slice(0, 18);
                setFormData({ ...formData, account_number: val });
                setErrors((prev) => ({ ...prev, account_number: "" }));
              }}
              placeholder="9–18 digit account number"
              maxLength={18}
            />
            {errors.account_number && (
              <p className="text-red-500 text-sm mt-1">{errors.account_number}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Bank Name <span className="text-red-500 ms-1">*</span></label>
            <input
              type="text"
              className={`form-input w-full ${errors.bank_name ? "border-red-500" : ""}`}
              value={formData.bank_name || ""}
              onChange={(e) => {
                const val = e.target.value.replace(/[^A-Za-z\s]/g, "");
                setFormData({ ...formData, bank_name: val });
                setErrors((prev) => ({ ...prev, bank_name: "" }));
              }}
              placeholder="Enter bank name"
              maxLength={100}
            />
            {errors.bank_name && (
              <p className="text-red-500 text-sm mt-1">{errors.bank_name}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Branch Name <span className="text-red-500 ms-1">*</span>
            </label>
            <input
              type="text"
              className={`form-input w-full ${errors.branch_name ? "border-red-500" : ""}`}
              value={formData.branch_name || ""}
              onChange={(e) => {
                const val = e.target.value.replace(/[^A-Za-z\s]/g, "");
                setFormData({ ...formData, branch_name: val });
                setErrors((prev) => ({ ...prev, branch_name: "" }));
              }}
              placeholder="Enter branch name"
              maxLength={100}
            />
            {errors.branch_name && (
              <p className="text-red-500 text-sm mt-1">{errors.branch_name}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">IFSC Code <span className="text-red-500 ms-1">*</span></label>
            <input
              type="text"
              className={`form-input w-full ${errors.ifsc_code ? "border-red-500" : ""}`}
              value={formData.ifsc_code || ""}
              onChange={(e) => {
                const val = e.target.value.replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 11);
                setFormData({ ...formData, ifsc_code: val });
                setErrors((prev) => ({ ...prev, ifsc_code: "" }));
              }}
              placeholder="e.g. SBIN0001234"
              maxLength={11}
            />
            {errors.ifsc_code && (
              <p className="text-red-500 text-sm mt-1">{errors.ifsc_code}</p>
            )}
          </div>
        </div>

        <div className="flex gap-3">
          <button
            onClick={handleAddOrUpdate}
            className="btn bg-blue-600 text-white"
          >
            <i className="mgc_add_line me-2"></i>
            {editingIndex !== null ? "Update Bank" : "Add Bank"}
          </button>
          {editingIndex !== null && (
            <button onClick={resetForm} className="btn bg-gray-400 text-white">
              Cancel
            </button>
          )}
        </div>
      </div>

      <div>
        <h3 className="font-semibold mb-4">Bank Accounts ({items.length})</h3>
        {items.length === 0 ? (
          <p className="text-gray-500 text-center py-4">
            No bank details added yet
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full table-auto">
              <thead className="bg-transparent border-b border-gray-200 dark:border-gray-700">
                <tr>
                  <th className="p-3 text-left">Account Type</th>
                  <th className="p-3 text-left">Account Number</th>
                  <th className="p-3 text-left">Bank Name</th>
                  <th className="p-3 text-left">Branch</th>
                  <th className="p-3 text-left">IFSC</th>
                  <th className="p-3 text-center">Action</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, index) => (
                  <tr key={index} className="border-b">
                    <td className="p-3">
                      {accountTypes.find(
                        (type) => String(type.id) === String(item.account_type),
                      )?.label ||
                        String(item.account_type) ||
                        "-"}
                    </td>
                    <td className="p-3">{item.account_number || "-"}</td>
                    <td className="p-3">{item.bank_name || "-"}</td>
                    <td className="p-3">{item.branch_name || "-"}</td>
                    <td className="p-3">{item.ifsc_code || "-"}</td>
                    <td className="p-3 text-center">
                      <button
                        onClick={() => handleEdit(index)}
                        className="text-blue-500 hover:text-blue-700 me-3"
                        title="Edit"
                      >
                        <i className="mgc_edit_line"></i>
                      </button>
                      <button
                        onClick={() => onDeleteBankDetail(index)}
                        className="text-red-500 hover:text-red-700"
                        title="Delete"
                      >
                        <i className="mgc_delete_line"></i>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default BankDetailsTab;
