import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import useDepartmentStore from "@/store/departmentStore";
import { useAuthorization } from "@/hooks/useAuthorization";
import { PageBreadcrumb, PaginationControls } from "@/components";
import { handleErrorResponse } from "@/utils/swalAlert";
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

export const DepartmentManagement: React.FC = () => {
  const navigate = useNavigate();
  const { user: currentUser } = useAuthorization();
  const { departments, loading, deleteDepartment, fetchDepartments } =
    useDepartmentStore();
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const { can_add, can_update, can_delete } = useModuleAccess("department");

  const stats = useMemo(
    () => ({
      total: departments.length,
      active: departments.filter((d) => d.status !== false).length,
    }),
    [departments],
  );

  useEffect(() => {
    fetchDepartments();
  }, [fetchDepartments]);

  const handleDelete = async (id: number) => {
    try {
      await deleteDepartment(id);
    } catch (error) {
      handleErrorResponse("Department", "delete", error);
    }
  };

  const filteredDepartments = useMemo(() => {
    const sorted = [...departments].sort((a, b) => b.id - a.id);
    if (!searchQuery.trim()) return sorted;
    const q = searchQuery.toLowerCase().trim();
    return sorted.filter((d) => d.name && d.name.toLowerCase().includes(q));
  }, [departments, searchQuery]);

  const pagination = paginateRows(filteredDepartments, currentPage);
  const pageDepartments = pagination.rows;

  return (
    <>
      <PageBreadcrumb
        name="Department Management"
        title="Department Management"
        breadCrumbItems={["Management", "Departments"]}
      />

      {/* Top Cards */}
      <div className="grid lg:grid-cols-3 md:grid-cols-2 grid-cols-1 gap-6 mb-6">
        <div className="card border-b-4 border-blue-500 dark:border-blue-400">
          <div className="p-5">
            <div className="flex justify-between items-center">
              <div>
                <p className="text-gray-500 text-sm dark:text-gray-400 mb-1">
                  Total Departments
                </p>
                <h3 className="text-3xl font-bold text-gray-800 dark:text-gray-100">
                  {stats.total}
                </h3>
              </div>
              <div className="w-14 h-14 rounded-2xl inline-flex items-center justify-center bg-blue-100 dark:bg-blue-900/50">
                <i className="mgc_user_3_line text-3xl text-blue-600 dark:text-blue-400" />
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
                  onClick={() => navigate("/management/departments/create")}
                  className="btn btn-primary"
                >
                  <i className="mgc_add_line text-base" />
                  <span>Add Department</span>
                </button>
              )}
            </div>

            <div className="relative min-w-[200px] max-w-xs">
              <i className="mgc_search_line absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm pointer-events-none" />
              <input
                type="text"
                placeholder="Search departments..."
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
                  Department Name
                </th>
                <th className="px-6 py-3.5 text-right text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700/60 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={3} className="py-16 text-center">
                    <div className="flex flex-col items-center gap-2 text-gray-400">
                      <div className="animate-spin rounded-full h-7 w-7 border-2 border-primary border-t-transparent" />
                      <span className="text-xs font-medium">Loading departments...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredDepartments.length === 0 ? (
                <tr>
                  <td colSpan={3} className="py-16 text-center">
                    <div className="flex flex-col items-center gap-2 text-gray-400">
                      <i className="mgc_department_line text-3xl" />
                      <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
                        {searchQuery
                          ? `No departments found matching "${searchQuery}"`
                          : "No departments found"}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                pageDepartments.map((department, index) => (
                  <tr
                    key={department.id}
                    className="hover:bg-gray-50/60 dark:hover:bg-gray-700/30 transition-colors"
                  >
                    <td className="py-3.5 ps-6 pe-3 font-medium text-xs text-gray-400">
                      {pagination.startIndex + index + 1}
                    </td>
                    <td className="px-4 py-3.5 font-medium text-gray-900 dark:text-gray-100">
                      {department.name}
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            navigate(
                              `/management/departments/view/${department.id}`,
                            )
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
                              navigate(
                                `/management/departments/edit/${department.id}`,
                              )
                            }
                            title="Edit"
                            className="p-1.5 rounded-lg text-gray-400 hover:text-amber-600 hover:bg-gray-100 dark:hover:bg-gray-700 transition"
                          >
                            <i className="mgc_edit_line text-base" />
                          </button>
                        )}
                        {can_delete && (
                          <button
                            type="button"
                            onClick={() => handleDelete(department.id)}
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
          totalItems={filteredDepartments.length}
          itemsPerPage={ITEMS_PER_PAGE}
          onPageChange={setCurrentPage}
        />
      </div>
    </>
  );
};

export default DepartmentManagement;
