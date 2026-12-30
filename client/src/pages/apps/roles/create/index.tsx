import { PageBreadcrumb } from "../../../../components";
import React, { useState } from "react";
import { useRoleStore } from "@/store";
import { useAuthorization } from "@/hooks/useAuthorization";
import { useNavigate } from "react-router-dom";
import { handleErrorResponse, handleSuccessResponse } from "@/utils/swalAlert";
import { RoleFormDataAdd } from "@/interface/roleInterface";

const RoleCreate: React.FC<{ isSuperAdminMode?: boolean }> = ({ isSuperAdminMode = false }) => {
  const navigate = useNavigate();
  const { user: currentUser } = useAuthorization();
  const { loading, addRole } = useRoleStore();
  const { roles, fetchRoles } = useRoleStore();

  const [formData, setFormData] = useState<RoleFormDataAdd>({
    name: "",
    description: "",
    organization_id: currentUser?.organization_id,
    parent_role_id: null,
  });

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value, type } = e.target as HTMLInputElement;
    setFormData((prev) => ({
      ...prev,
      [name]:
        type === "checkbox" ? (e.target as HTMLInputElement).checked : value,
    }));
  };

  React.useEffect(() => {
    fetchRoles(true, isSuperAdminMode);
  }, [fetchRoles]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name) {
      handleErrorResponse("Role", "create", "Role name is required");
      return;
    }

    try {
      await addRole({
        ...formData,
        created_by: currentUser?.id,
        branch_type: isSuperAdminMode ? 'superadmin' : null,
      });
      navigate(isSuperAdminMode ? "/admin/roles" : "/management/roles");
    } catch (error) {
      // Error handled by store
    }
  };

  const handleCancel = () => {
    navigate(isSuperAdminMode ? "/admin/roles" : "/management/roles");
  };

  return (
    <>
      <PageBreadcrumb
        name="Create Role"
        title="Create Role"
        breadCrumbItems={["Role Management", "Create Role"]}
      />

      <form onSubmit={handleSubmit} className="space-y-6 pb-10">
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200/80 dark:border-gray-700 shadow-sm p-6 space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-gray-100 dark:border-gray-700">
            <i className="mgc_safe_shield_line text-primary text-lg"></i>
            <h6 className="font-bold text-sm uppercase tracking-wider text-gray-800 dark:text-gray-200">
              Role Definition & Hierarchy
            </h6>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">
                Role Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                className="form-input w-full"
                required
                placeholder="e.g. Finance Officer / Field Coordinator"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">
                Parent Role (Optional)
              </label>
              <select
                name="parent_role_id"
                value={formData.parent_role_id ?? ""}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    parent_role_id: e.target.value
                      ? Number(e.target.value)
                      : null,
                  }))
                }
                className="form-select w-full"
              >
                <option value="">None (Top-Level Role)</option>
                {roles.map((r) => (
                  <option key={r.id} value={String(r.id)}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Action Buttons Bar */}
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200/80 dark:border-gray-700 shadow-sm p-6">
          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={handleCancel}
              className="px-6 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 text-sm font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 transition shadow-2xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-8 py-2.5 rounded-xl text-sm font-semibold text-white bg-primary hover:bg-primary/90 transition shadow-sm disabled:opacity-60 flex items-center gap-2"
            >
              {loading && (
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
              )}
              <span>Create Role</span>
            </button>
          </div>
        </div>
      </form>
    </>
  );
};

export default RoleCreate;
