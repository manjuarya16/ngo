import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

// components
import { PageBreadcrumb } from "../../../components";

// store
import { useBranchStore } from "@/store";
import { handleSuccessResponse, handleErrorResponse } from "@/utils/swalAlert";

const BranchManagement = () => {
  const { branches, loading, getBranches, deleteBranch } = useBranchStore();
  const navigate = useNavigate();
  const [filteredBranches, setFilteredBranches] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    getBranches();
  }, [getBranches]);

  useEffect(() => {
    if (branches && branches.length > 0) {
      if (searchQuery.trim() === "") {
        setFilteredBranches(branches);
      } else {
        const filtered = branches.filter(
          (branch) =>
            branch.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            branch.city?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            branch.phone?.includes(searchQuery),
        );
        setFilteredBranches(filtered);
      }
    }
  }, [branches, searchQuery]);

  const handleDelete = async (id: string) => {
    if (
      window.confirm(
        "Are you sure you want to delete this branch? This action cannot be undone.",
      )
    ) {
      try {
        await deleteBranch(id);
        handleSuccessResponse("Branch", "deleted");
      } catch (error) {
        handleErrorResponse("Branch", "delete", error);
      }
    }
  };

  return (
    <>
      <PageBreadcrumb
        name="Branch Management"
        title="Branch Management"
        breadCrumbItems={["Konrix", "Branch", "Management"]}
      />

      {/* Statistics Cards */}
      <div className="grid lg:grid-cols-4 md:grid-cols-2 grid-cols-1 gap-6 mb-6">
        <div className="card">
          <div className="p-5">
            <div className="flex justify-between">
              <div className="w-20 h-20 rounded-full inline-flex items-center justify-center bg-primary/20">
                <i className="mgc_building_2_line text-4xl text-primary"></i>
              </div>
              <div className="text-right">
                <h3 className="text-gray-700 mt-1 text-2xl font-bold mb-5 dark:text-gray-300">
                  {branches.length}
                </h3>
                <p className="text-gray-500 mb-1 truncate dark:text-gray-400">
                  Total Branches
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="p-5">
            <div className="flex justify-between">
              <div className="w-20 h-20 rounded-full inline-flex items-center justify-center bg-success/20">
                <i className="mgc_check_circle_line text-4xl text-success"></i>
              </div>
              <div className="text-right">
                <h3 className="text-gray-700 mt-1 text-2xl font-bold mb-5 dark:text-gray-300">
                  {branches.filter((b) => b.status === true).length}
                </h3>
                <p className="text-gray-500 mb-1 truncate dark:text-gray-400">
                  Active Branches
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="p-5">
            <div className="flex justify-between">
              <div className="w-20 h-20 rounded-full inline-flex items-center justify-center bg-warning/20">
                <i className="mgc_star_line text-4xl text-warning"></i>
              </div>
              <div className="text-right">
                <h3 className="text-gray-700 mt-1 text-2xl font-bold mb-5 dark:text-gray-300">
                  {branches.filter((b) => b.is_main === true).length}
                </h3>
                <p className="text-gray-500 mb-1 truncate dark:text-gray-400">
                  Main Branches
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="p-5">
            <div className="flex justify-between">
              <div className="w-20 h-20 rounded-full inline-flex items-center justify-center bg-danger/20">
                <i className="mgc_close_circle_line text-4xl text-danger"></i>
              </div>
              <div className="text-right">
                <h3 className="text-gray-700 mt-1 text-2xl font-bold mb-5 dark:text-gray-300">
                  {branches.filter((b) => b.status === false).length}
                </h3>
                <p className="text-gray-500 mb-1 truncate dark:text-gray-400">
                  Inactive Branches
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Branches Table */}
      <div className="card">
        <div className="flex flex-wrap justify-between items-center gap-4 p-6">
          <div className="flex-1 min-w-[200px]">
            <input
              type="text"
              placeholder="Search by name, city or phone..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="form-input"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              to="/apps/branch/create"
              className="btn bg-success/20 text-sm font-medium text-success hover:text-white hover:bg-success"
            >
              <i className="mgc_add_circle_line me-2"></i>
              Create Branch
            </Link>

            <button
              type="button"
              className="btn bg-success/25 text-lg font-medium text-success hover:text-white hover:bg-success"
            >
              <i className="mgc_settings_3_line"></i>
            </button>
          </div>
        </div>

        <div className="relative overflow-x-auto">
          <table className="w-full divide-y divide-gray-300 dark:divide-gray-700">
            <thead className="bg-slate-300 bg-opacity-20 border-t dark:bg-slate-800 divide-gray-300 dark:border-gray-700">
              <tr>
                <th
                  scope="col"
                  className="py-3.5 ps-4 pe-3 text-left text-sm font-semibold text-gray-900 dark:text-gray-200"
                >
                  ID
                </th>
                <th
                  scope="col"
                  className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900 dark:text-gray-200"
                >
                  Branch Name
                </th>
                <th
                  scope="col"
                  className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900 dark:text-gray-200"
                >
                  City
                </th>
                <th
                  scope="col"
                  className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900 dark:text-gray-200"
                >
                  State
                </th>
                <th
                  scope="col"
                  className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900 dark:text-gray-200"
                >
                  Phone
                </th>
                <th
                  scope="col"
                  className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900 dark:text-gray-200"
                >
                  Type
                </th>
                <th
                  scope="col"
                  className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900 dark:text-gray-200"
                >
                  Status
                </th>
                <th
                  scope="col"
                  className="px-3 py-3.5 text-center text-sm font-semibold text-gray-900 dark:text-gray-200"
                >
                  Action
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {filteredBranches && filteredBranches.length > 0 ? (
                filteredBranches.map((branch, idx) => (
                  <tr key={idx}>
                    <td className="whitespace-nowrap py-4 ps-4 pe-3 text-sm font-medium text-gray-900 dark:text-gray-200">
                      <b>{branch.id}</b>
                    </td>
                    <td className="whitespace-nowrap py-4 px-3 text-sm font-medium text-gray-900 dark:text-gray-200">
                      {branch.name}
                    </td>
                    <td className="whitespace-nowrap py-4 px-3 text-sm text-gray-500 dark:text-gray-400">
                      {branch.city}
                    </td>
                    <td className="whitespace-nowrap py-4 px-3 text-sm text-gray-500 dark:text-gray-400">
                      {branch.state}
                    </td>
                    <td className="whitespace-nowrap py-4 px-3 text-sm text-gray-500 dark:text-gray-400">
                      {branch.phone}
                    </td>
                    <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                      <div
                        className={`inline-flex items-center gap-1.5 py-1 px-3 rounded text-xs font-medium ${
                          branch.is_main
                            ? "bg-warning/25 text-warning"
                            : "bg-primary/25 text-primary"
                        }`}
                      >
                        {branch.is_main ? "Main" : "Sub"}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                      <div
                        className={`inline-flex items-center gap-1.5 py-1 px-3 rounded text-xs text-white font-medium ${
                          branch.status ? "bg-success/90" : "bg-dark/80"
                        }`}
                      >
                        {branch.status ? "Active" : "Inactive"}
                      </div>
                    </td>
                    <td className="whitespace-nowrap py-4 px-3 text-center text-sm font-medium">
                      <Link
                        to={`/apps/branch/edit/${branch.id}`}
                        className="inline-flex items-center me-2"
                      >
                        <i className="mgc_edit_line text-lg text-primary hover:text-primary/80"></i>
                      </Link>
                      <button
                        onClick={() => handleDelete(branch.id)}
                        className="inline-flex items-center ms-2"
                      >
                        <i className="mgc_delete_line text-xl text-danger hover:text-danger/80"></i>
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-gray-500">
                    No branches found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
};

export default BranchManagement;
