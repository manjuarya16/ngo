import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import useBranchStore from "@/store/branchStore";
import { useAuthorization } from "@/hooks/useAuthorization";
import { PageBreadcrumb, PaginationControls } from "@/components";
import {
  handleErrorResponse,
  handleSuccessResponse,
  showConfirmDialog,
} from "@/utils/swalAlert";
import useModuleAccess from "@/hooks/useModuleAccess";

const ITEMS_PER_PAGE = 10;

const paginateRows = <T,>(rows: T[], page: number) => {
  const totalPages = Math.ceil(rows.length / ITEMS_PER_PAGE);
  const startIndex = (page - 1) * ITEMS_PER_PAGE;
  return {
    totalPages,
    startIndex,
    rows: rows.slice(startIndex, startIndex + ITEMS_PER_PAGE),
  };
};

export const BranchManagement: React.FC = () => {
  const navigate = useNavigate();
  const { user: currentUser } = useAuthorization();
  const { branches, loading, deleteBranch, getBranches, updateBranch } =
    useBranchStore();
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const { can_add, can_update, can_delete } = useModuleAccess("branch");

  const activeBranches = useMemo(
    () =>
      [...branches]
        .filter((branch) => branch.status !== false)
        .sort((a, b) => Number(b.id) - Number(a.id)),
    [branches],
  );

  const filteredBranches = useMemo(() => {
    if (!searchQuery.trim()) return activeBranches;
    const q = searchQuery.toLowerCase().trim();
    return activeBranches.filter(
      (b) =>
        (b.name && b.name.toLowerCase().includes(q)) ||
        (b.code && b.code.toLowerCase().includes(q)) ||
        (b.city && b.city.toLowerCase().includes(q)) ||
        (b.location && b.location.toLowerCase().includes(q)),
    );
  }, [activeBranches, searchQuery]);

  const stats = useMemo(
    () => ({
      total: activeBranches.length,
      main: activeBranches.filter((branch) => branch.is_main).length,
    }),
    [activeBranches],
  );

  useEffect(() => {
    getBranches();
  }, [getBranches]);

  const handleDelete = async (id: number) => {
    const result = await showConfirmDialog(
      "Delete Branch?",
      "Are you sure you want to delete this branch? This action cannot be undone.",
    );
    if (!result.isConfirmed) return;
    try {
      await deleteBranch(id.toString());
      handleSuccessResponse("Branch", "deleted", null);
    } catch (error) {
      handleErrorResponse("Branch", "delete", error);
    }
  };

  const handleSetMain = async (branch: any) => {
    if (branch.is_main) return;
    try {
      await updateBranch(String(branch.id), {
        name: branch.name,
        code: branch.code,
        city: branch.city,
        state: branch.state,
        pincode: branch.pincode,
        phone: branch.phone,
        status: branch.status,
        is_main: true,
      });
      handleSuccessResponse("Branch", "updated", null);
      getBranches();
    } catch (error) {
      handleErrorResponse("Branch", "update", error);
    }
  };

  const pagination = paginateRows(filteredBranches, currentPage);
  const pageBranches = pagination.rows;

  return (
    <>
      <PageBreadcrumb
        name="Branch Management"
        title="Branch Management"
        breadCrumbItems={["Management", "Branches"]}
      />

      {/* Top Cards */}
      <div className="grid lg:grid-cols-3 md:grid-cols-2 grid-cols-1 gap-6 mb-6">
        <div className="card border-b-4 border-emerald-500 dark:border-emerald-400">
          <div className="p-5">
            <div className="flex justify-between items-center">
              <div>
                <p className="text-gray-500 text-sm dark:text-gray-400 mb-1">
                  Active Branches
                </p>
                <h3 className="text-3xl font-bold text-gray-800 dark:text-gray-100">
                  {stats.total}
                </h3>
              </div>
              <div className="w-14 h-14 rounded-2xl inline-flex items-center justify-center bg-emerald-100 dark:bg-emerald-900/50">
                <i className="mgc_check_circle_line text-3xl text-emerald-600 dark:text-emerald-400" />
              </div>
            </div>
          </div>
        </div>

        <div className="card border-b-4 border-blue-500 dark:border-blue-400">
          <div className="p-5">
            <div className="flex justify-between items-center">
              <div>
                <p className="text-gray-500 text-sm dark:text-gray-400 mb-1">
                  Main Branches
                </p>
                <h3 className="text-3xl font-bold text-gray-800 dark:text-gray-100">
                  {stats.main}
                </h3>
              </div>
              <div className="w-14 h-14 rounded-2xl inline-flex items-center justify-center bg-blue-100 dark:bg-blue-900/50">
                <i className="mgc_building_2_line text-3xl text-blue-600 dark:text-blue-400" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        {/* Toolbar */}
        <div className="p-5 border-b border-gray-200 dark:border-gray-700">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              {can_add && (
                <button
                  onClick={() => navigate("/management/branches/create")}
                  className="btn btn-primary"
                >
                  <i className="mgc_add_line text-base" />
                  <span>Add Branch</span>
                </button>
              )}
            </div>

            <div className="relative min-w-[200px] max-w-xs">
              <i className="mgc_search_line absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm pointer-events-none" />
              <input
                type="text"
                placeholder="Search branches..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                className="form-input pl-9 pr-8 text-xs h-9 w-full rounded-lg"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setCurrentPage(1);
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-xs"
                >
                  <i className="mgc_close_line" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="relative overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-gray-50/75 dark:bg-gray-900/50 border-b border-gray-200/80 dark:border-gray-700">
              <tr>
                <th className="py-3.5 ps-6 pe-3 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 w-12">
                  #
                </th>
                <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  Branch Name
                </th>
                <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  Code
                </th>
                <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  Location
                </th>
                <th className="px-4 py-3.5 text-center text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  Main Branch
                </th>
                <th className="px-6 py-3.5 text-right text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700/60 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center">
                    <div className="flex flex-col items-center gap-2 text-gray-400">
                      <div className="animate-spin rounded-full h-7 w-7 border-2 border-primary border-t-transparent" />
                      <span className="text-xs font-medium">Loading branches...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredBranches.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center">
                    <div className="flex flex-col items-center gap-2 text-gray-400">
                      <i className="mgc_building_2_line text-3xl" />
                      <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
                        {searchQuery
                          ? `No branches found matching "${searchQuery}"`
                          : "No branches found"}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                pageBranches.map((branch, index) => (
                  <tr
                    key={branch.id}
                    className="hover:bg-gray-50/60 dark:hover:bg-gray-700/30 transition-colors"
                  >
                    <td className="py-3.5 ps-6 pe-3 font-medium text-xs text-gray-400">
                      {pagination.startIndex + index + 1}
                    </td>
                    <td className="px-4 py-3.5 font-medium text-gray-900 dark:text-gray-100">
                      {branch.name}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="font-mono text-xs font-medium px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300">
                        {branch.code || `BRN-${String(branch.id).padStart(3, "0")}`}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-gray-500 dark:text-gray-400">
                      {branch.location || branch.city || "-"}
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      {branch.is_main ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300">
                          <i className="mgc_check_circle_line me-1" />
                          Main
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleSetMain(branch)}
                          className="px-2 py-0.5 rounded text-xs font-medium text-gray-500 dark:text-gray-400 hover:text-primary hover:bg-gray-100 dark:hover:bg-gray-700 transition"
                        >
                          Set as Main
                        </button>
                      )}
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            navigate(`/management/branches/view/${branch.id}`)
                          }
                          title="View"
                          className="p-1.5 rounded-lg text-gray-400 hover:text-primary hover:bg-gray-100 dark:hover:bg-gray-700 transition"
                        >
                          <i className="mgc_eye_2_line text-base" />
                        </button>
                        {can_update && (
                          <button
                            type="button"
                            onClick={() =>
                              navigate(`/management/branches/edit/${branch.id}`)
                            }
                            title="Edit"
                            className="p-1.5 rounded-lg text-gray-400 hover:text-amber-600 hover:bg-gray-100 dark:hover:bg-gray-700 transition"
                          >
                            <i className="mgc_edit_line text-base" />
                          </button>
                        )}
                        {can_delete && !branch.is_main && (
                          <button
                            type="button"
                            onClick={() => handleDelete(branch.id)}
                            title="Delete"
                            className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-gray-100 dark:hover:bg-gray-700 transition"
                          >
                            <i className="mgc_delete_line text-base" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Footer Pagination */}
        <PaginationControls
          currentPage={currentPage}
          totalPages={pagination.totalPages}
          startIndex={pagination.startIndex}
          totalItems={filteredBranches.length}
          itemsPerPage={ITEMS_PER_PAGE}
          onPageChange={setCurrentPage}
        />
      </div>
    </>
  );
};

export default BranchManagement;
