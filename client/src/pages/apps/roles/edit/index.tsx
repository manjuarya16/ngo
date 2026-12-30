import { PageBreadcrumb } from "../../../../components";
import React, { useEffect, useState } from "react";
import { useRoleStore } from "@/store";
import { useAuthorization } from "@/hooks/useAuthorization";
import { useNavigate, useParams } from "react-router-dom";
import { handleErrorResponse, handleSuccessResponse } from "@/utils/swalAlert";
import { roleSchema } from "@/schemas/roleSchema";
import { ZodError } from "zod";
import { RoleFormDataEdit } from "@/interface/roleInterface";

const RoleEdit = () => {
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
    fetchRoles();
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
      handleSuccessResponse("Role", "updated", null);
      navigate("/management/roles");
    } catch (error) {
      if (error instanceof ZodError) {
        const newErrors: Record<string, string> = {};
        error.issues.forEach((err: any) => {
          const path = err.path.join(".");
          newErrors[path] = err.message;
        });
        setErrors(newErrors);
      } else {
        handleErrorResponse("Role", "update", error);
      }
    }
  };

  const handleCancel = () => {
    navigate("/management/roles");
  };

  return (
    <>
      <PageBreadcrumb
        name="Edit Role"
        title="Edit Role"
        breadCrumbItems={["Role Management", "Edit Role"]}
      />

      <div className="space-y-6">
        <div className="card p-6">
          <div className="flex justify-between items-center mb-6">
            <p className="card-title">Role Information</p>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Role Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  disabled={isVolunteerRole} // ← disable name for volunteer role
                  className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 dark:bg-slate-700 dark:border-slate-600 ${
                    isVolunteerRole
                      ? "bg-gray-100 dark:bg-slate-800 cursor-not-allowed opacity-60"
                      : errors.name
                        ? "border-red-500 focus:ring-red-500"
                        : "border-gray-300 focus:ring-primary"
                  }`}
                  required
                  placeholder="Enter role name"
                />
                {errors.name && (
                  <p className="mt-1 text-sm text-red-500">{errors.name}</p>
                )}
              </div>

              <div className="md:col-span-1">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Parent Role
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
                  className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 dark:bg-slate-700 dark:border-slate-600"
                >
                  <option value="">None</option>
                  {roles
                    .filter(
                      (r) => r.id !== formData.id && Number(r.id) !== 10, // ← hide volunteer from parent dropdown
                    )
                    .map((r) => (
                      <option key={r.id} value={String(r.id)}>
                        {r.name}
                      </option>
                    ))}
                </select>
              </div>
            </div>

            {/* Buttons */}
            <div className="flex justify-start gap-3 mt-6">
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center rounded-md border border-transparent bg-green-500 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-green-600 disabled:opacity-50"
              >
                {loading ? "Saving..." : "Save"}
              </button>
              <button
                type="button"
                onClick={handleCancel}
                className="inline-flex items-center rounded-md border border-transparent bg-gray-400 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-gray-500"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
};

export default RoleEdit;
