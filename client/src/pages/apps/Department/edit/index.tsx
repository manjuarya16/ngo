import { PageBreadcrumb } from "../../../../components";
import React, { useEffect, useState } from "react";
import useDepartmentStore from "@/store/departmentStore";
import { useAuthorization } from "@/hooks/useAuthorization";
import { useNavigate, useParams } from "react-router-dom";
import { handleErrorResponse, handleSuccessResponse } from "@/utils/swalAlert";
import { roleSchema } from "@/schemas/roleSchema";
import { departmentSchema } from "@/schemas/departmentSchema";
import { ZodError } from "zod";
import { DepartmentFormDataEdit } from "@/interface/departmentInterface";

const DepartmentEdit = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user: currentUser } = useAuthorization();
  const { departments, loading, fetchDepartments, updateDepartment } =
    useDepartmentStore();

  const [formData, setFormData] = useState<DepartmentFormDataEdit>({
    id: undefined,
    name: "",
    organization_id: currentUser?.organization_id,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  // Get the role to edit
  useEffect(() => {
    const loadData = async () => {
      await fetchDepartments();
    };
    loadData();
  }, [fetchDepartments]);

  useEffect(() => {
    if (id && departments.length > 0) {
      const roleId = parseInt(id);
      const dept = departments.find((r) => parseInt(r.id as any) === roleId);
      if (dept) {
        setFormData({
          id: dept.id,
          name: dept.name || "",
          organization_id: dept.organization_id,
        });
      }
    }
  }, [id, departments]);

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
    // Clear error for this field when user starts typing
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
      // Validate using department schema (no description)
      const validatedData = departmentSchema.parse(formData);

      if (!formData.id) {
        handleErrorResponse("Department", "update", "Invalid department ID");
        return;
      }

      await updateDepartment(formData.id, {
        name: validatedData.name,
        updated_by: currentUser?.id,
      });
      handleSuccessResponse("Department", "updated", null);
      navigate("/management/departments");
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
    navigate("/management/departments");
  };

  return (
    <>
      <PageBreadcrumb
        name="Edit Department"
        title="Edit Department"
        breadCrumbItems={["Department Management", "Edit Department"]}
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
                className={`form-input w-full ${
                  errors.name ? "border-red-500 focus:border-red-500 focus:ring-red-500" : ""
                }`}
                required
                placeholder="e.g. Finance & Accounting / Human Resources"
              />
              {errors.name && (
                <p className="mt-1 text-sm text-red-500">{errors.name}</p>
              )}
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

export default DepartmentEdit;
