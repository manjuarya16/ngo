import { PageBreadcrumb } from "../../../../components";
import React, { useState } from "react";
import useDepartmentStore from "@/store/departmentStore";
import { useAuthorization } from "@/hooks/useAuthorization";
import { useNavigate } from "react-router-dom";
import { handleErrorResponse, handleSuccessResponse } from "@/utils/swalAlert";
import { DepartmentFormDataAdd } from "@/interface/departmentInterface";

const DepartmentCreate = () => {
  const navigate = useNavigate();
  const { user: currentUser } = useAuthorization();
  const { loading, addDepartment } = useDepartmentStore();

  const [formData, setFormData] = useState<DepartmentFormDataAdd>({
    name: "",
    organization_id: currentUser?.organization_id,
  });

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;
    // Sanitize to allow only letters and spaces (no numbers or special characters)
    const sanitizedValue = name === "name" ? value.replace(/[^a-zA-Z\s]/g, "") : value;
    setFormData((prev) => ({
      ...prev,
      [name]: sanitizedValue,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name) {
      handleErrorResponse(
        "Department",
        "create",
        "Department name is required",
      );
      return;
    }

    try {
      await addDepartment({
        ...formData,
        created_by: currentUser?.id,
      });
      handleSuccessResponse("Department", "created", null);
      navigate("/management/departments");
    } catch (error) {
      handleErrorResponse("Department", "create", error);
    }
  };

  const handleCancel = () => {
    navigate("/management/departments");
  };

  return (
    <>
      <PageBreadcrumb
        name="Create Department"
        title="Create Department"
        breadCrumbItems={["Department Management", "Create Department"]}
      />

      <form onSubmit={handleSubmit} className="space-y-6 pb-10">
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200/80 dark:border-gray-700 shadow-sm p-6 space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-gray-100 dark:border-gray-700">
            <i className="mgc_department_line text-primary text-lg"></i>
            <h6 className="font-bold text-sm uppercase tracking-wider text-gray-800 dark:text-gray-200">
              Department Information
            </h6>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">
                Department Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                className="form-input w-full"
                required
                placeholder="e.g. Finance & Accounting / Human Resources"
              />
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
              <span>Create Department</span>
            </button>
          </div>
        </div>
      </form>
    </>
  );
};

export default DepartmentCreate;
