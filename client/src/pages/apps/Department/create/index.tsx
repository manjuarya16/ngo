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

      <div className="grid  gap-6">
        {/* RIGHT SIDE - Form */}
        <div className=" space-y-6">
          <div className="card p-6">
            <div className="flex justify-between items-center mb-6">
              <p className="card-title">Department Information</p>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="grid md:grid-cols-2 gap-4">
                {/* Role Name */}
                <div className="md:col-span-1">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Department Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary dark:bg-slate-700 dark:border-slate-600"
                    required
                    placeholder="Enter department name"
                  />
                </div>

                {/* removed description field */}
              </div>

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
        </div>
      </div>
    </>
  );
};

export default DepartmentCreate;
