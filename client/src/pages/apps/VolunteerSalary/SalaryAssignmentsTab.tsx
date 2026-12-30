import React, { useEffect, useMemo, useState } from "react";
import { useAuthStore } from "@/store";
import { useVolunteerAttendanceStore } from "@/store/volunteerAttendanceStore";
import { showErrorAlert, showSuccessAlert } from "@/utils/swalAlert";
import type {
  SalaryAssignableUser,
  SalaryUserType,
  UserSalaryAssignment,
} from "@/interface/volunteerAttendanceInterface";

const today = new Date().toISOString().slice(0, 10);

const emptyForm: UserSalaryAssignment = {
  user_id: 0,
  user_type: "staff",
  base_amount: 0,
  transport_allowance: 0,
  medical_allowance: 0,
  special_allowance: 0,
  overtime_rate: null,
  effective_from: today,
  effective_to: "",
  pf_applicable: null,
  esi_applicable: null,
  payment_mode: "Bank Transfer",
  cheque_number: "",
  bank_name: "",
  bank_account_name: "",
  bank_account_number: "",
  ifsc_code: "",
  pan_number: "",
  upi_id: "",
  auto_generate_slip: null,
  email_slip: null,
  remarks: "",
};

const fmt = (n?: number | null) =>
  `Rs. ${(n ?? 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const salaryTypeLabel = (type?: string | null) => {
  if (type === "daily_wage") return "Daily Wage";
  if (type === "volunteer") return "Volunteer";
  return "Staff";
};

const parseNullableBool = (value: string) => {
  if (value === "settings") return null;
  return value === "yes";
};

const boolToSelect = (value?: boolean | null) => {
  if (value === true) return "yes";
  if (value === false) return "no";
  return "settings";
};

const needsBankAccount = (paymentMode?: string | null) =>
  ["Bank Transfer", "NEFT", "RTGS"].includes(paymentMode || "");

const needsChequeDetails = (paymentMode?: string | null) =>
  paymentMode === "Cheque";

const needsUpiDetails = (paymentMode?: string | null) => paymentMode === "UPI";

const SalaryAssignmentsTab: React.FC = () => {
  const { user } = useAuthStore();
  const {
    loading,
    salaryAssignments,
    salaryAssignableUsers,
    fetchSalaryAssignableUsers,
    fetchAllUserSalaryAssignments,
    saveUserSalaryAssignment,
    deleteUserSalaryAssignment,
  } = useVolunteerAttendanceStore();

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [formData, setFormData] = useState<UserSalaryAssignment>(emptyForm);

  useEffect(() => {
    fetchSalaryAssignableUsers();
    fetchAllUserSalaryAssignments();
  }, [fetchSalaryAssignableUsers, fetchAllUserSalaryAssignments]);

  const usersById = useMemo(() => {
    const map = new Map<number, SalaryAssignableUser>();
    salaryAssignableUsers.forEach((u) => map.set(Number(u.user_id), u));
    return map;
  }, [salaryAssignableUsers]);

  const allUserRows = useMemo(() => {
    return salaryAssignableUsers.map((u) => {
      const existing = salaryAssignments.find((a) => Number(a.user_id) === Number(u.user_id));
      if (existing) {
        return { ...existing, is_custom: true };
      }
      return {
        id: undefined as number | undefined,
        user_id: Number(u.user_id),
        user_name: u.user_name,
        user_email: u.user_email,
        role_name: u.role_name || "Member",
        user_type: (u.assigned_user_type || u.inferred_user_type || "staff") as SalaryUserType,
        base_amount: Number(u.assigned_base_amount || 0),
        transport_allowance: Number(u.assigned_transport_allowance || 0),
        medical_allowance: Number(u.assigned_medical_allowance || 0),
        special_allowance: Number(u.assigned_special_allowance || 0),
        overtime_rate: u.assigned_overtime_rate ? Number(u.assigned_overtime_rate) : null,
        effective_from: today,
        effective_to: "",
        pf_applicable: null,
        esi_applicable: null,
        payment_mode: "Bank Transfer",
        is_custom: false,
      };
    });
  }, [salaryAssignableUsers, salaryAssignments]);

  const filteredAssignments = allUserRows.filter((assignment) => {
    const haystack = `${assignment.user_name || ""} ${assignment.user_email || ""} ${assignment.role_name || ""}`.toLowerCase();
    return (
      (!searchQuery || haystack.includes(searchQuery.toLowerCase())) &&
      (!typeFilter || assignment.user_type === typeFilter)
    );
  });

  const selectedUser = usersById.get(Number(formData.user_id));
  const amountLabel =
    formData.user_type === "staff"
      ? "Gross Monthly Salary"
      : formData.user_type === "daily_wage"
        ? "Daily Wage Rate"
        : "Monthly Stipend";

  const openForm = (assignment?: any) => {
    if (assignment && assignment.is_custom && assignment.id) {
      setEditingId(Number(assignment.id));
      setFormData({
        ...emptyForm,
        ...assignment,
        effective_from: assignment.effective_from?.slice(0, 10) || today,
        effective_to: assignment.effective_to ? assignment.effective_to.slice(0, 10) : "",
      });
    } else if (assignment) {
      setEditingId(null);
      setFormData({
        ...emptyForm,
        ...assignment,
        user_id: Number(assignment.user_id),
        effective_from: today,
        effective_to: "",
      });
    } else {
      setEditingId(null);
      setFormData(emptyForm);
    }
    setShowForm(true);
  };

  const closeForm = () => {
    setEditingId(null);
    setFormData(emptyForm);
    setShowForm(false);
  };

  const setField = (name: keyof UserSalaryAssignment, value: any) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleUserChange = (userId: number) => {
    const userOption = usersById.get(Number(userId));
    const nextType = userOption?.assigned_user_type || userOption?.inferred_user_type || "staff";
    const nextDefaultAmount = Number(userOption?.assigned_base_amount || 0);

    setFormData((prev) => ({
      ...prev,
      user_id: Number(userId),
      user_type: nextType,
      base_amount: nextDefaultAmount,
      transport_allowance: Number(userOption?.assigned_transport_allowance || 0),
      medical_allowance: Number(userOption?.assigned_medical_allowance || 0),
      special_allowance: Number(userOption?.assigned_special_allowance || 0),
      overtime_rate: Number(userOption?.assigned_overtime_rate || 0) || null,
    }));
  };

  const handleTypeChange = (userType: SalaryUserType) => {
    setFormData((prev) => ({
      ...prev,
      user_type: userType,
      base_amount: prev.base_amount,
    }));
  };

  const handleSave = async () => {
    if (!formData.user_id) {
      showErrorAlert("Validation Error", "Please select a member.");
      return;
    }
    if (!formData.effective_from) {
      showErrorAlert("Validation Error", "Please select an effective from date.");
      return;
    }
    if (formData.effective_to && formData.effective_to < formData.effective_from) {
      showErrorAlert("Validation Error", "Effective To date cannot be before Effective From date.");
      return;
    }
    if (Number(formData.base_amount) <= 0) {
      showErrorAlert("Validation Error", `Please enter a valid positive amount for ${amountLabel.toLowerCase()}.`);
      return;
    }

    // Validate PAN format if provided
    if (formData.pan_number && formData.pan_number.trim() !== "") {
      const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
      if (!panRegex.test(formData.pan_number.trim().toUpperCase())) {
        showErrorAlert("Invalid PAN Number", "PAN must be a valid 10-character code (e.g. ABCDE1234F).");
        return;
      }
    }

    // Validate IFSC format if provided or needed
    if (formData.ifsc_code && formData.ifsc_code.trim() !== "") {
      const ifscRegex = /^[A-Z]{4}0[A-Z0-9]{6}$/;
      if (!ifscRegex.test(formData.ifsc_code.trim().toUpperCase())) {
        showErrorAlert("Invalid IFSC Code", "IFSC must be a valid 11-character code (e.g. SBIN0001234).");
        return;
      }
    }

    // Validate Bank Account Number
    if (formData.bank_account_number && formData.bank_account_number.trim() !== "") {
      const accRegex = /^\d{9,18}$/;
      if (!accRegex.test(formData.bank_account_number.trim())) {
        showErrorAlert("Invalid Account Number", "Bank account number must be numeric and between 9 to 18 digits.");
        return;
      }
    }

    // Validate UPI ID
    if (formData.upi_id && formData.upi_id.trim() !== "") {
      const upiRegex = /^[\w.\-_]{2,256}@[a-zA-Z]{2,64}$/;
      if (!upiRegex.test(formData.upi_id.trim())) {
        showErrorAlert("Invalid UPI ID", "UPI ID must be in valid format (e.g. username@bank).");
        return;
      }
    }

    try {
      await saveUserSalaryAssignment({
        ...formData,
        id: editingId || undefined,
        base_amount: Number(formData.base_amount),
        transport_allowance: Number(formData.transport_allowance || 0),
        medical_allowance: Number(formData.medical_allowance || 0),
        special_allowance: Number(formData.special_allowance || 0),
        overtime_rate: formData.overtime_rate ? Number(formData.overtime_rate) : null,
        pan_number: formData.pan_number ? formData.pan_number.trim().toUpperCase() : null,
        ifsc_code: formData.ifsc_code ? formData.ifsc_code.trim().toUpperCase() : null,
        bank_account_number: formData.bank_account_number ? formData.bank_account_number.trim() : null,
        upi_id: formData.upi_id ? formData.upi_id.trim() : null,
        effective_to: formData.effective_to || null,
        created_by: Number(user?.id || 1),
      });
      showSuccessAlert("Success", "Salary assignment saved successfully.");
      await Promise.all([fetchAllUserSalaryAssignments(), fetchSalaryAssignableUsers()]);
      closeForm();
    } catch (err: any) {
      showErrorAlert("Save Failed", err.response?.data?.message || err.message || "Failed to save salary assignment.");
    }
  };

  const handleDelete = async (id?: number) => {
    if (!id) return;
    if (!confirm("Are you sure you want to delete this salary assignment?")) return;
    try {
      await deleteUserSalaryAssignment(Number(id));
      showSuccessAlert("Deleted", "Salary assignment deleted.");
      await Promise.all([fetchAllUserSalaryAssignments(), fetchSalaryAssignableUsers()]);
    } catch (err: any) {
      showErrorAlert("Delete Failed", err.response?.data?.message || err.message || "Failed to delete salary assignment.");
    }
  };

  return (
    <div className="p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100">Salary Assignments</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Assign salary, daily wage, or stipend to each member. Global settings still control deductions and defaults.
          </p>
        </div>
        {!showForm && (
          <button
            onClick={() => openForm()}
            className="px-4 py-2 text-sm font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors flex items-center gap-2"
          >
            <i className="mgc_add_line" />
            Assign Salary
          </button>
        )}
      </div>

      {!showForm && (
        <div className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-xl p-4 text-sm text-emerald-800 dark:text-emerald-300 flex items-start gap-3">
          <i className="mgc_information_line text-base mt-0.5 flex-shrink-0" />
          <span>
            Payroll calculation uses these assignments first. If no assignment exists, it falls back to the role-based type and existing salary settings.
          </span>
        </div>
      )}

      {showForm ? (
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between pb-4 border-b border-gray-200 dark:border-gray-700">
            <h5 className="text-base font-bold text-gray-800 dark:text-gray-100">
              {editingId ? "Edit Salary Assignment" : "New Salary Assignment"}
            </h5>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div>
              <label className="text-xs font-medium text-gray-600 dark:text-gray-400 block mb-1">Select User *</label>
              <select
                value={formData.user_id}
                onChange={(e) => handleUserChange(Number(e.target.value))}
                className="form-select w-full text-sm"
                disabled={!!editingId}
              >
                <option value={0}>Select a user...</option>
                {salaryAssignableUsers.map((u) => (
                  <option key={u.user_id} value={u.user_id}>
                    {u.user_name} - {u.role_name || "Member"}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-medium text-gray-600 dark:text-gray-400 block mb-1">Compensation Type *</label>
              <select
                value={formData.user_type}
                onChange={(e) => handleTypeChange(e.target.value as SalaryUserType)}
                className="form-select w-full text-sm bg-gray-50 dark:bg-gray-800"
                disabled
              >
                <option value="staff">Fixed Staff</option>
                <option value="daily_wage">Daily Wage</option>
                <option value="volunteer">Volunteer</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-medium text-gray-600 dark:text-gray-400 block mb-1">{amountLabel} *</label>
              <input
                type="number"
                value={formData.base_amount}
                onChange={(e) => setField("base_amount", parseFloat(e.target.value) || 0)}
                className="form-input w-full text-sm"
                min="0"
                step="0.01"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-600 dark:text-gray-400 block mb-1">OT Rate per Hour (Rs.)</label>
              <input
                type="number"
                value={formData.overtime_rate || ""}
                onChange={(e) => setField("overtime_rate", e.target.value === "" ? null : parseFloat(e.target.value) || 0)}
                className="form-input w-full text-sm"
                min="0"
                step="0.01"
                placeholder="Use organization default"
              />
            </div>
          </div>

          <div>
            <h6 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-3">
              User-Specific Allowances
            </h6>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="text-xs font-medium text-gray-600 dark:text-gray-400 block mb-1">Transport Allowance (Rs.)</label>
                <input
                  type="number"
                  value={formData.transport_allowance}
                  onChange={(e) => setField("transport_allowance", parseFloat(e.target.value) || 0)}
                  className="form-input w-full text-sm"
                  min="0"
                  step="0.01"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-600 dark:text-gray-400 block mb-1">Medical Allowance (Rs.)</label>
                <input
                  type="number"
                  value={formData.medical_allowance}
                  onChange={(e) => setField("medical_allowance", parseFloat(e.target.value) || 0)}
                  className="form-input w-full text-sm"
                  min="0"
                  step="0.01"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-600 dark:text-gray-400 block mb-1">Special Allowance (Rs.)</label>
                <input
                  type="number"
                  value={formData.special_allowance}
                  onChange={(e) => setField("special_allowance", parseFloat(e.target.value) || 0)}
                  className="form-input w-full text-sm"
                  min="0"
                  step="0.01"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="text-xs font-medium text-gray-600 dark:text-gray-400 block mb-1">Effective From *</label>
              <input
                type="date"
                value={formData.effective_from}
                onChange={(e) => setField("effective_from", e.target.value)}
                className="form-input w-full text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-600 dark:text-gray-400 block mb-1">Effective To</label>
              <input
                type="date"
                value={formData.effective_to || ""}
                onChange={(e) => setField("effective_to", e.target.value)}
                className="form-input w-full text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-600 dark:text-gray-400 block mb-1">PF Applicable</label>
              <select
                value={boolToSelect(formData.pf_applicable)}
                onChange={(e) => setField("pf_applicable", parseNullableBool(e.target.value))}
                className="form-select w-full text-sm"
              >
                <option value="settings">As per settings</option>
                <option value="yes">Yes</option>
                <option value="no">No</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-600 dark:text-gray-400 block mb-1">ESI Applicable</label>
              <select
                value={boolToSelect(formData.esi_applicable)}
                onChange={(e) => setField("esi_applicable", parseNullableBool(e.target.value))}
                className="form-select w-full text-sm"
              >
                <option value="settings">As per settings</option>
                <option value="yes">Yes</option>
                <option value="no">No</option>
              </select>
            </div>
          </div>

          <div>
            <h6 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-3">
              Bank Details
            </h6>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="text-xs font-medium text-gray-600 dark:text-gray-400 block mb-1">Payment Mode</label>
              <select
                value={formData.payment_mode || ""}
                onChange={(e) => setField("payment_mode", e.target.value)}
                className="form-select w-full text-sm"
              >
                {["Bank Transfer", "Cash", "Cheque", "UPI", "NEFT", "RTGS"].map((mode) => (
                  <option key={mode} value={mode}>{mode}</option>
                ))}
              </select>
            </div>
            {needsBankAccount(formData.payment_mode) && (
              <>
                <div>
                  <label className="text-xs font-medium text-gray-600 dark:text-gray-400 block mb-1">Account Holder Name</label>
                  <input value={formData.bank_account_name || ""} onChange={(e) => setField("bank_account_name", e.target.value)} className="form-input w-full text-sm" />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-600 dark:text-gray-400 block mb-1">Account Number</label>
                  <input value={formData.bank_account_number || ""} onChange={(e) => setField("bank_account_number", e.target.value)} className="form-input w-full text-sm" />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-600 dark:text-gray-400 block mb-1">IFSC Code</label>
                  <input value={formData.ifsc_code || ""} onChange={(e) => setField("ifsc_code", e.target.value.toUpperCase())} className="form-input w-full text-sm uppercase" />
                </div>
              </>
            )}
            {needsChequeDetails(formData.payment_mode) && (
              <>
                <div>
                  <label className="text-xs font-medium text-gray-600 dark:text-gray-400 block mb-1">Cheque Number</label>
                  <input value={formData.cheque_number || ""} onChange={(e) => setField("cheque_number", e.target.value)} className="form-input w-full text-sm" />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-600 dark:text-gray-400 block mb-1">Bank Name</label>
                  <input value={formData.bank_name || ""} onChange={(e) => setField("bank_name", e.target.value)} className="form-input w-full text-sm" />
                </div>
              </>
            )}
            {needsUpiDetails(formData.payment_mode) && (
              <div>
                <label className="text-xs font-medium text-gray-600 dark:text-gray-400 block mb-1">UPI ID</label>
                <input value={formData.upi_id || ""} onChange={(e) => setField("upi_id", e.target.value)} className="form-input w-full text-sm" />
              </div>
            )}
              <div>
                <label className="text-xs font-medium text-gray-600 dark:text-gray-400 block mb-1">PAN Number</label>
                <input value={formData.pan_number || ""} onChange={(e) => setField("pan_number", e.target.value.toUpperCase())} className="form-input w-full text-sm uppercase" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div>
              <label className="text-xs font-medium text-gray-600 dark:text-gray-400 block mb-1">Auto-generate Slip</label>
              <select
                value={boolToSelect(formData.auto_generate_slip)}
                onChange={(e) => setField("auto_generate_slip", parseNullableBool(e.target.value))}
                className="form-select w-full text-sm"
              >
                <option value="settings">As per settings</option>
                <option value="yes">Yes</option>
                <option value="no">No</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-600 dark:text-gray-400 block mb-1">Email Slip</label>
              <select
                value={boolToSelect(formData.email_slip)}
                onChange={(e) => setField("email_slip", parseNullableBool(e.target.value))}
                className="form-select w-full text-sm"
              >
                <option value="settings">As per settings</option>
                <option value="yes">Yes</option>
                <option value="no">No</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-600 dark:text-gray-400 block mb-1">Role Detected</label>
              <div className="form-input w-full text-sm bg-gray-50 dark:bg-gray-800 text-gray-500">
                {selectedUser ? salaryTypeLabel(selectedUser.inferred_user_type) : "Select a user"}
              </div>
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-gray-600 dark:text-gray-400 block mb-1">Remarks</label>
            <textarea
              value={formData.remarks || ""}
              onChange={(e) => setField("remarks", e.target.value)}
              className="form-input w-full text-sm"
              rows={2}
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
            <button onClick={closeForm} className="px-4 py-2 text-sm font-medium rounded-lg border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={loading}
              className="px-4 py-2 text-sm font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60 transition-colors flex items-center gap-2"
            >
              {loading ? <i className="mgc_loading_4_line animate-spin" /> : <i className="mgc_save_line" />}
              Save Assignment
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-full md:max-w-sm">
              <i className="mgc_search_line absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                className="form-input pl-9 text-sm"
                placeholder="Search by name, email, or role..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <select className="form-select text-sm w-full md:w-auto" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
              <option value="">All Types</option>
              <option value="staff">Staff</option>
              <option value="daily_wage">Daily Wage</option>
              <option value="volunteer">Volunteer</option>
            </select>
            <span className="ml-auto text-xs text-gray-400">{filteredAssignments.length} assignments</span>
          </div>

          <div className="relative overflow-x-auto rounded-lg">
            <table className="w-full text-sm divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-800 text-xs uppercase tracking-wider text-gray-600 dark:text-gray-300">
                <tr>
                  {["#", "Member", "Type", "Assigned Amount", "Allowances", "Effective", "PF/ESI", "Payment", "Status", "Actions"].map((h) => (
                    <th key={h} className="px-4 py-3 text-left whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700 bg-white dark:bg-gray-900">
                {filteredAssignments.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-16 text-center text-gray-400 dark:text-gray-500">
                      <i className="mgc_user_add_line text-5xl block mb-3 opacity-30" />
                      {searchQuery || typeFilter ? "No matching salary assignments found." : "No salary assignments configured yet."}
                    </td>
                  </tr>
                ) : filteredAssignments.map((assignment, idx) => {
                  const isActive = !assignment.effective_to || new Date(assignment.effective_to) >= new Date();
                  return (
                    <tr key={assignment.id || assignment.user_id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                      <td className="px-4 py-3 text-gray-500">{idx + 1}</td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-gray-800 dark:text-gray-200 text-sm">{assignment.user_name}</div>
                        <div className="text-xs text-gray-400">{assignment.role_name}</div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
                          {salaryTypeLabel(assignment.user_type)}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-medium text-gray-800 dark:text-gray-200">{fmt(Number(assignment.base_amount))}</td>
                      <td className="px-4 py-3 text-xs text-gray-600 dark:text-gray-400">
                        Transport: {fmt(Number(assignment.transport_allowance || 0))}
                        <br />
                        Medical: {fmt(Number(assignment.medical_allowance || 0))}
                        <br />
                        Special: {fmt(Number(assignment.special_allowance || 0))}
                      </td>
                      <td className="px-4 py-3 text-gray-600 dark:text-gray-400 text-xs">
                        {assignment.effective_from ? new Date(assignment.effective_from).toLocaleDateString("en-IN") : "-"}
                        <span className="text-gray-400"> to </span>
                        {assignment.effective_to ? new Date(assignment.effective_to).toLocaleDateString("en-IN") : "Ongoing"}
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-600 dark:text-gray-400">
                        PF: {assignment.pf_applicable === null || assignment.pf_applicable === undefined ? "Settings" : assignment.pf_applicable ? "Yes" : "No"}
                        <br />
                        ESI: {assignment.esi_applicable === null || assignment.esi_applicable === undefined ? "Settings" : assignment.esi_applicable ? "Yes" : "No"}
                      </td>
                      <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{assignment.payment_mode || "-"}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                          (assignment as any).is_custom
                            ? (isActive ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400" : "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400")
                            : "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400"
                        }`}>
                          {(assignment as any).is_custom ? (isActive ? "Custom Active" : "Expired") : "Org Default"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => openForm(assignment)}
                            className="px-2.5 py-1 text-xs font-medium rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-900/30 dark:text-blue-400 dark:hover:bg-blue-900/50 transition-colors flex items-center gap-1"
                            title={(assignment as any).is_custom ? "Edit Assignment" : "Assign Custom Salary"}
                          >
                            <i className={(assignment as any).is_custom ? "mgc_edit_line" : "mgc_add_line"} />
                            <span>{(assignment as any).is_custom ? "Edit" : "Assign"}</span>
                          </button>
                          {(assignment as any).is_custom && assignment.id && (
                            <button
                              onClick={() => handleDelete(assignment.id)}
                              className="px-2 py-1 text-xs font-medium rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 dark:bg-rose-900/30 dark:text-rose-400 dark:hover:bg-rose-900/50 transition-colors"
                              title="Delete"
                            >
                              <i className="mgc_delete_line" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
};

export default SalaryAssignmentsTab;
