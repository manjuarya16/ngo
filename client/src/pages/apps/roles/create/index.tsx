import { PageBreadcrumb } from "../../../../components";
import React, { useState } from "react";
import { useRoleStore } from "@/store";
import { useAuthorization } from "@/hooks/useAuthorization";
import { useNavigate } from "react-router-dom";
import { handleErrorResponse, handleSuccessResponse } from "@/utils/swalAlert";
import { RoleFormDataAdd } from "@/interface/roleInterface";

const RoleCreate = () => {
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
    fetchRoles();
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
      });
      handleSuccessResponse("Role", "created", null);
      navigate("/management/roles");
    } catch (error) {
      handleErrorResponse("Role", "create", error);
    }
  };

  const handleCancel = () => {
    navigate("/management/roles");
  };

  return (
    <>
      <PageBreadcrumb
        name="Create Role"
        title="Create Role"
        breadCrumbItems={["Role Management", "Create Role"]}
      />

      <div className="card p-6">
        <div className="flex justify-between items-center mb-6">
          <p className="card-title">Role Information</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="grid md:grid-cols-2 gap-4">
            <div className="md:col-span-1">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Role Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary dark:bg-slate-700 dark:border-slate-600"
                required
                placeholder="Enter role name"
              />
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
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary dark:bg-slate-700 dark:border-slate-600"
              >
                <option value="">None</option>
                {roles.map((r) => (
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
              {loading ? "Creating..." : "Create"}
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
    </>
  );
};

export default RoleCreate;
