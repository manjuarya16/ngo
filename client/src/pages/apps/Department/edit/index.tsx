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

      <div className="grid  gap-6">
        {/* LEFT SIDE - Icon */}

        {/* RIGHT SIDE - Form */}
        <div className=" space-y-6">
          <div className="card p-6">
            <div className="flex justify-between items-center mb-8">
              <p className="card-title">Department Information</p>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="grid md:grid-cols-2 gap-4">
                {/* Department Name */}
                <div className="md:col-span-1">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Department Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 dark:bg-slate-700 dark:border-slate-600 ${
                      errors.name
                        ? "border-red-500 focus:ring-red-500"
                        : "border-gray-300 focus:ring-primary"
                    }`}
                    required
                    placeholder="Enter department name"
                  />
                  {errors.name && (
                    <p className="mt-1 text-sm text-red-500">{errors.name}</p>
                  )}
                </div>

                {/* description removed */}
              </div>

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
      </div>
    </>
  );
};

export default DepartmentEdit;
