import { PageBreadcrumb } from "../../../../components";
import React, { useEffect, useState } from "react";
import { useRoleStore } from "@/store";
import { useAuthorization } from "@/hooks/useAuthorization";
import { useNavigate, useParams } from "react-router-dom";
import { handleErrorResponse, handleSuccessResponse } from "@/utils/swalAlert";
import { roleSchema } from "@/schemas/roleSchema";
import { ZodError } from "zod";
import { RoleFormDataEdit } from "@/interface/roleInterface";

const RoleEdit: React.FC<{ isSuperAdminMode?: boolean }> = ({ isSuperAdminMode = false }) => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user: currentUser } = useAuthorization();
  const { roles, loading, fetchRoles, updateRole } = useRoleStore();

  const isVolunteerRole = Number(id) === 10; // ← add this

  const [formData, setFormData] = useState<RoleFormDataEdit>({
    id: undefined,
    name: "",
    organization_id: currentUser?.organization_id,
    parent_role_id: null,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    fetchRoles(true, isSuperAdminMode);
  }, []);

  useEffect(() => {
    if (id && roles.length > 0) {
      const roleId = parseInt(id);
      const role = roles.find((r) => parseInt(r.id as any) === roleId);
      if (role) {
        setFormData({
          id: role.id,
          name: role.name || "",
          organization_id: role.organization_id,
          parent_role_id: role.parent_role_id ?? null,
        });
      }
    }
  }, [id, roles]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value, type } = e.target as HTMLInputElement;
    setFormData((prev) => ({
      ...prev,
      [name]:
        type === "checkbox" ? (e.target as HTMLInputElement).checked : value,
    }));
    if (errors[name]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const validatedData = roleSchema.parse(formData);

      if (!formData.id) {
        handleErrorResponse("Role", "update", "Invalid role ID");
        return;
      }

      await updateRole(formData.id, {
        name: validatedData.name,
        parent_role_id: formData.parent_role_id ?? null,
        updated_by: currentUser?.id,
      });
      navigate(isSuperAdminMode ? "/admin/roles" : "/management/roles");
    } catch (error) {
      if (error instanceof ZodError) {
        const newErrors: Record<string, string> = {};
        error.issues.forEach((err: any) => {
          const path = err.path.join(".");
          newErrors[path] = err.message;
        });
        setErrors(newErrors);
      }
    }
  };

  const handleCancel = () => {
    navigate(isSuperAdminMode ? "/admin/roles" : "/management/roles");
  };

  return (
    <>
      <PageBreadcrumb
        name="Edit Role"
        title="Edit Role"
        breadCrumbItems={["Role Management", "Edit Role"]}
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
                disabled={isVolunteerRole}
                className={`form-input w-full ${
                  isVolunteerRole
                    ? "bg-gray-50 dark:bg-gray-900/50 cursor-not-allowed opacity-70"
                    : errors.name
                      ? "border-red-500 focus:border-red-500 focus:ring-red-500"
                      : ""
                }`}
                required
                placeholder="Enter role name"
              />
              {errors.name && (
                <p className="mt-1 text-sm text-red-500">{errors.name}</p>
              )}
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
                {roles
                  .filter(
                    (r) => r.id !== formData.id && Number(r.id) !== 10,
                  )
                  .map((r) => (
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
              <span>Save Changes</span>
            </button>
          </div>
        </div>
      </form>
    </>
  );
};

export default RoleEdit;
