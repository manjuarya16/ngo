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
                placeholder="Auto-generated from branch name"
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
              {loading ? "Creating..." : "Create"}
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

export default BranchCreate;
