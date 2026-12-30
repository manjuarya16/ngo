import React, { useState, useEffect } from "react";
import { useVolunteerAttendanceStore } from "@/store/volunteerAttendanceStore";
import { useAuthStore } from "@/store";

interface UserSalaryComponent {
  id?: number;
  user_id: number;
  user_name?: string;
  user_email?: string;
  role_name?: string;
  transport_allowance: number;
  medical_allowance: number;
  special_allowance: number;
  effective_from: string;
  effective_to?: string;
  remarks?: string;
}

const fmt = (n?: number | null) =>
  `₹${(n ?? 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const UserAllowancesTab: React.FC = () => {
  const { user } = useAuthStore();
  const {
    userSalaryComponents,
    monthlyPayroll,
    loading,
    fetchAllUserSalaryComponents,
    saveUserSalaryComponents,
    deleteUserSalaryComponents,
    fetchMonthlyPayroll,
  } = useVolunteerAttendanceStore();

  const [showForm, setShowForm] = useState(false);
  const [editingComponent, setEditingComponent] = useState<UserSalaryComponent | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const [formData, setFormData] = useState<UserSalaryComponent>({
    user_id: 0,
    transport_allowance: 0,
    medical_allowance: 0,
    special_allowance: 0,
    effective_from: new Date().toISOString().slice(0, 10),
    effective_to: "",
    remarks: "",
  });

  useEffect(() => {
    fetchAllUserSalaryComponents();
    fetchMonthlyPayroll({ month: "", type: "", status: "", search: "" });
  }, []);

  const handleOpenForm = (component?: any) => {
    if (component) {
      setEditingComponent(component);
      setFormData({
        ...component,
        effective_from: component.effective_from ? new Date(component.effective_from).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10),
        effective_to: component.effective_to ? new Date(component.effective_to).toISOString().slice(0, 10) : "",
      });
    } else {
      setEditingComponent(null);
      setFormData({
        user_id: 0,
        transport_allowance: 0,
        medical_allowance: 0,
        special_allowance: 0,
        effective_from: new Date().toISOString().slice(0, 10),
        effective_to: "",
        remarks: "",
      });
    }
    setShowForm(true);
  };

  const handleCancelForm = () => {
    setShowForm(false);
    setEditingComponent(null);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name.includes("allowance") ? parseFloat(value) || 0 : value,
    }));
  };

  const handleSave = async () => {
    try {
      if (!formData.user_id || formData.user_id === 0) {
        alert("Please select a user");
        return;
      }

      await saveUserSalaryComponents({
        ...formData,
        id: editingComponent?.id,
        created_by: user?.id || 1,
      });

      await fetchAllUserSalaryComponents();
      handleCancelForm();
    } catch (error) {
      console.error("Failed to save user allowances", error);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this allowance configuration?")) return;

    try {
      await deleteUserSalaryComponents(id);
      await fetchAllUserSalaryComponents();
    } catch (error) {
      console.error("Failed to delete user allowances", error);
    }
  };

  const filteredComponents = userSalaryComponents.filter((comp: any) =>
    !searchQuery ||
    comp.user_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    comp.user_email?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="p-5 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100">User-Specific Allowances</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Configure custom Transport, Medical, and Special allowances for individual staff members
          </p>
        </div>
        {!showForm && (
          <button
            onClick={() => handleOpenForm()}
            className="px-4 py-2 text-sm font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors flex items-center gap-2"
          >
            <i className="mgc_add_line" />
            Add User Allowance
          </button>
        )}
      </div>

      {!showForm && (
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-4 text-sm text-blue-800 dark:text-blue-300 flex items-start gap-3">
          <i className="mgc_information_line text-base mt-0.5 flex-shrink-0" />
          <span>
            User-specific allowances override global settings during salary calculation. If no user-specific allowance is set, the system falls back to global settings.
          </span>
        </div>
      )}

      {showForm ? (
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between pb-4 border-b border-gray-200 dark:border-gray-700">
            <h5 className="text-base font-bold text-gray-800 dark:text-gray-100">
              {editingComponent ? "Edit User Allowances" : "Add User Allowances"}
            </h5>
          </div>

          <div className="space-y-4">
            <div>
              <label className="text-xs font-medium text-gray-600 dark:text-gray-400 block mb-1">Select User *</label>
              <select
                name="user_id"
                value={formData.user_id}
                onChange={handleInputChange}
                className="form-select w-full text-sm"
                disabled={!!editingComponent}
              >
                <option value={0}>Select a user...</option>
                {monthlyPayroll.map((u: any) => (
                  <option key={u.user_id} value={u.user_id}>
                    {u.user_name} — {u.role_name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="text-xs font-medium text-gray-600 dark:text-gray-400 block mb-1">Transport Allowance (₹)</label>
                <input
                  type="number"
                  name="transport_allowance"
                  value={formData.transport_allowance}
                  onChange={handleInputChange}
                  className="form-input w-full text-sm"
                  step="0.01"
                  min="0"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-600 dark:text-gray-400 block mb-1">Medical Allowance (₹)</label>
                <input
                  type="number"
                  name="medical_allowance"
                  value={formData.medical_allowance}
                  onChange={handleInputChange}
                  className="form-input w-full text-sm"
                  step="0.01"
                  min="0"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-600 dark:text-gray-400 block mb-1">Special Allowance (₹)</label>
                <input
                  type="number"
                  name="special_allowance"
                  value={formData.special_allowance}
                  onChange={handleInputChange}
                  className="form-input w-full text-sm"
                  step="0.01"
                  min="0"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-medium text-gray-600 dark:text-gray-400 block mb-1">Effective From *</label>
                <input
                  type="date"
                  name="effective_from"
                  value={formData.effective_from}
                  onChange={handleInputChange}
                  className="form-input w-full text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-600 dark:text-gray-400 block mb-1">Effective To (Optional)</label>
                <input
                  type="date"
                  name="effective_to"
                  value={formData.effective_to || ""}
                  onChange={handleInputChange}
                  className="form-input w-full text-sm"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-gray-600 dark:text-gray-400 block mb-1">Remarks (Optional)</label>
              <textarea
                name="remarks"
                value={formData.remarks || ""}
                onChange={handleInputChange}
                className="form-input w-full text-sm"
                rows={2}
                placeholder="Optional notes..."
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
            <button
              onClick={handleCancelForm}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={loading}
              className="px-4 py-2 text-sm font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60 transition-colors flex items-center gap-2"
            >
              {loading ? <i className="mgc_loading_4_line animate-spin" /> : <i className="mgc_save_line" />}
              Save Allowances
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="relative max-w-md">
            <i className="mgc_search_line absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              className="form-input pl-9 text-sm"
              placeholder="Search by name or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

      <div className="relative overflow-x-auto rounded-lg">
        <table className="w-full text-sm divide-y divide-gray-200 dark:divide-gray-700">
          <thead className="bg-gray-50 dark:bg-gray-800 text-xs uppercase tracking-wider text-gray-600 dark:text-gray-300">
            <tr>
              {["#", "Member", "Transport", "Medical", "Special", "Effective From", "Effective To", "Status", "Actions"].map(h => (
                <th key={h} className="px-4 py-3 text-left whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-700 bg-white dark:bg-gray-900">
            {filteredComponents.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-16 text-center text-gray-400 dark:text-gray-500">
                  <i className="mgc_user_star_line text-5xl block mb-3 opacity-30" />
                  {searchQuery ? "No matching allowance configurations found." : "No user-specific allowances configured yet."}
                </td>
              </tr>
            ) : (
              filteredComponents.map((comp: any, idx: number) => {
                const isActive = !comp.effective_to || new Date(comp.effective_to) >= new Date();
                return (
                  <tr key={comp.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                    <td className="px-4 py-3 text-gray-500">{idx + 1}</td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-gray-800 dark:text-gray-200 text-sm">{comp.user_name}</div>
                      <div className="text-xs text-gray-400">{comp.role_name}</div>
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-800 dark:text-gray-200">{fmt(comp.transport_allowance)}</td>
                    <td className="px-4 py-3 font-medium text-gray-800 dark:text-gray-200">{fmt(comp.medical_allowance)}</td>
                    <td className="px-4 py-3 font-medium text-gray-800 dark:text-gray-200">{fmt(comp.special_allowance)}</td>
                    <td className="px-4 py-3 text-gray-600 dark:text-gray-400 text-xs">
                      {comp.effective_from ? new Date(comp.effective_from).toLocaleDateString("en-IN") : "—"}
                    </td>
                    <td className="px-4 py-3 text-gray-600 dark:text-gray-400 text-xs">
                      {comp.effective_to ? new Date(comp.effective_to).toLocaleDateString("en-IN") : "Ongoing"}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                        isActive
                          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400"
                          : "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400"
                      }`}>
                        {isActive ? "Active" : "Expired"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleOpenForm(comp)}
                          className="px-2 py-1 text-xs font-medium rounded bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-900/30 dark:text-blue-400 dark:hover:bg-blue-900/50 transition-colors"
                          title="Edit"
                        >
                          <i className="mgc_edit_line" />
                        </button>
                        <button
                          onClick={() => handleDelete(comp.id)}
                          className="px-2 py-1 text-xs font-medium rounded bg-rose-50 text-rose-700 hover:bg-rose-100 dark:bg-rose-900/30 dark:text-rose-400 dark:hover:bg-rose-900/50 transition-colors"
                          title="Delete"
                        >
                          <i className="mgc_delete_line" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
        </>
      )}
    </div>
  );
};

export default UserAllowancesTab;
