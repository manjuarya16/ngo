import { PageBreadcrumb } from "../../../../components";
import React, { useState, useEffect } from "react";
import useBranchStore from "@/store/branchStore";
import { useAuthorization } from "@/hooks/useAuthorization";
import { useNavigate } from "react-router-dom";
import { handleErrorResponse, handleSuccessResponse } from "@/utils/swalAlert";
import { BranchFormDataAdd } from "@/interface/branchInterface";

const BranchCreate = () => {
  const navigate = useNavigate();
  const { user: currentUser } = useAuthorization();
  const { loading, createBranch } = useBranchStore();

  const [formData, setFormData] = useState<BranchFormDataAdd>({
    name: "",
    code: "",
    location: "",
    is_main: false,
    created_by: currentUser?.id || 0,
  });

  // Fetch branches fresh and generate next code on every mount
  useEffect(() => {
    const generateNextCode = async () => {
      try {
        await useBranchStore.getState().getBranches();
        const allBranches = useBranchStore.getState().branches || [];
        // Find the max branch ID to generate the next code
        let maxId = 0;
        allBranches.forEach((branch: any) => {
          if (branch.id > maxId) maxId = branch.id;
        });
        const nextCode = `BRN-${String(maxId + 1).padStart(3, "0")}`;
        setFormData((prev) => ({
          ...prev,
          code: nextCode,
        }));
      } catch {
        setFormData((prev) => ({
          ...prev,
          code: "BRN-001",
        }));
      }
    };
    generateNextCode();
  }, []);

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
      handleErrorResponse("Branch", "create", "Branch name is required");
      return;
    }

    try {
      await createBranch({ 
        ...formData, 
        city: formData.location, // map location to city for backend 
        created_by: currentUser?.id 
      });
      handleSuccessResponse("Branch", "created", null);
      navigate("/management/branches");
    } catch (error) {
      handleErrorResponse("Branch", "create", error);
    }
  };

  return (
    <>
      <PageBreadcrumb
        name="Create Branch"
        title="Create Branch"
        breadCrumbItems={["Branch Management", "Create Branch"]}
      />

      <form onSubmit={handleSubmit} className="space-y-6 pb-10">
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200/80 dark:border-gray-700 shadow-sm p-6 space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-gray-100 dark:border-gray-700">
            <i className="mgc_building_2_line text-primary text-lg"></i>
            <h6 className="font-bold text-sm uppercase tracking-wider text-gray-800 dark:text-gray-200">
              Branch Information
            </h6>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">
                Branch Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                className="form-input w-full"
                required
                placeholder="e.g. Headquarters / Mumbai Branch"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">
                Branch Code
              </label>
              <input
                type="text"
                name="code"
                value={formData.code || ""}
                disabled
                className="form-input w-full bg-gray-50 dark:bg-gray-900/50 font-mono text-primary font-bold cursor-not-allowed opacity-90"
                placeholder="Auto-generated"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">
                Location / City
              </label>
              <input
                type="text"
                name="location"
                value={formData.location || ""}
                onChange={handleChange}
                className="form-input w-full"
                placeholder="e.g. 123 Business District, Central City"
              />
            </div>
          </div>
        </div>

        {/* Action Buttons Bar */}
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200/80 dark:border-gray-700 shadow-sm p-6">
          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => navigate("/management/branches")}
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
              <span>Create Branch</span>
            </button>
          </div>
        </div>
      </form>
    </>
  );
};

export default BranchCreate;
