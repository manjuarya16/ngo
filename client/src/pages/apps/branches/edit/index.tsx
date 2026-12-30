import { PageBreadcrumb } from "../../../../components";
import React, { useEffect, useState } from "react";
import useBranchStore from "@/store/branchStore";
import { useAuthorization } from "@/hooks/useAuthorization";
import { useNavigate, useParams } from "react-router-dom";
import { handleErrorResponse, handleSuccessResponse } from "@/utils/swalAlert";
import { BranchFormDataEdit } from "@/interface/branchInterface";

const BranchEdit = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user: currentUser } = useAuthorization();
  const { branches, loading, getBranches, updateBranch } = useBranchStore();

  const [formData, setFormData] = useState<BranchFormDataEdit>({
    id: "",
    name: "",
    code: "",
    location: "",
    is_main: false,
    status: true,
    updated_by: currentUser?.id || 0,
  });

  useEffect(() => {
    getBranches();
  }, [getBranches]);

  useEffect(() => {
    if (id && branches.length > 0) {
      const branch = branches.find((b) => String(b.id) === String(id));
      if (branch) {
        setFormData({
          id: branch.id,
          name: branch.name || "",
          code: `BRN-${String(branch.id).padStart(3, "0")}`,
          location: branch.location || branch.city || "",
          is_main: branch.is_main ?? false,
          status: branch.status ?? true,
          updated_by: currentUser?.id || 0,
        });
      }
    }
  }, [id, branches]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value, type } = e.target as HTMLInputElement;
    const checked = (e.target as HTMLInputElement).checked;
    
    // Sanitize location to prevent special characters (allow alphanumeric, spaces, commas, periods, hyphens)
    let sanitizedValue = name === "location" ? value.replace(/[^a-zA-Z0-9\s,\.-]/g, "") : value;
    
    // Sanitize branch name to prevent numbers and special characters (only allow letters and spaces)
    if (name === "name") {
      sanitizedValue = value.replace(/[^a-zA-Z\s]/g, "");
    }
    
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : sanitizedValue,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name) {
      handleErrorResponse("Branch", "update", "Branch name is required");
      return;
    }

    if (!formData.id) {
      handleErrorResponse("Branch", "update", "Invalid branch ID");
      return;
    }

    try {
      await updateBranch(String(formData.id), {
        name: formData.name,
        code: formData.code,
        location: formData.location, // still pass location just in case
        city: formData.location,     // map location to city for backend
        is_main: formData.is_main,
        updated_by: currentUser?.id,
      });
      handleSuccessResponse("Branch", "updated", null);
      navigate("/management/branches");
    } catch (error) {
      handleErrorResponse("Branch", "update", error);
    }
  };

  return (
    <>
      <PageBreadcrumb
        name="Edit Branch"
        title="Edit Branch"
        breadCrumbItems={["Branch Management", "Edit Branch"]}
      />

      <div className="card p-6">
        {/* <div className="flex justify-between items-center mb-6">
          <p className="card-title">Branch Information</p>
          <div className="inline-flex items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-700 w-9 h-9">
            <i className="mgc_building_2_line"></i>
          </div>
        </div> */}

        <form onSubmit={handleSubmit}>
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Branch Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary dark:bg-slate-700 dark:border-slate-600"
                required
                placeholder="Enter branch name"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Branch Code
              </label>
              <input
                type="text"
                name="code"
                value={formData.code || ""}
                disabled
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary dark:bg-slate-700 dark:border-slate-600 bg-gray-100 dark:bg-slate-800 cursor-not-allowed"
                placeholder="Auto-generated"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Location
              </label>
              <input
                type="text"
                name="location"
                value={formData.location || ""}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary dark:bg-slate-700 dark:border-slate-600"
                placeholder="Enter branch location"
              />
            </div>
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
              onClick={() => navigate("/management/branches")}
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

export default BranchEdit;
