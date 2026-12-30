import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import useDepartmentStore from "@/store/departmentStore";
import { useAuthorization } from "@/hooks/useAuthorization";
import { PageBreadcrumb } from "@/components";
import { handleErrorResponse, handleSuccessResponse } from "@/utils/swalAlert";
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

const PaginationControls = ({
  currentPage,
  totalPages,
  startIndex,
  totalItems,
  onPageChange,
}: {
  currentPage: number;
  totalPages: number;
  startIndex: number;
  totalItems: number;
  onPageChange: (p: number) => void;
}) => {
  if (totalPages <= 1) return null;
  const getPageNumbers = (current: number, total: number) => {
    const delta = 1,
      range = [],
      rangeWithDots: (number | string)[] = [];
    let l: number | undefined;
    for (let i = 1; i <= total; i++) {
      if (
        i === 1 ||
        i === total ||
        (i >= current - delta && i <= current + delta)
      )
        range.push(i);
    }
    for (const i of range) {
      if (l) {
        if (i - l === 2) rangeWithDots.push(l + 1);
        else if (i - l > 2) rangeWithDots.push("...");
      }
      rangeWithDots.push(i);
      l = i;
    }
    return rangeWithDots;
  };
  return (
    <div className="flex justify-between items-center p-4">
      <div className="text-sm text-gray-600 dark:text-gray-400">
        Showing {startIndex + 1} to{" "}
        {Math.min(startIndex + ITEMS_PER_PAGE, totalItems)} of {totalItems}{" "}
        entries
      </div>
      <div className="flex gap-2">
        <button
          onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          disabled={currentPage === 1}
          className="btn btn-sm"
        >
          Previous
        </button>
        {getPageNumbers(currentPage, totalPages).map((page, idx) =>
          page === "..." ? (
            <span
              key={`dots-${idx}`}
              className="px-2 py-1 text-gray-500 self-center"
            >
              ...
            </span>
          ) : (
            <button
              key={page}
              onClick={() => onPageChange(page as number)}
              className={`btn btn-sm ${currentPage === page ? "bg-blue-600 text-white" : "bg-gray-200 dark:bg-gray-700"}`}
            >
              {page}
            </button>
          ),
        )}
        <button
          onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
          disabled={currentPage === totalPages}
          className="btn btn-sm"
        >
          Next
        </button>
      </div>
    </div>
  );
};

export const DepartmentManagement: React.FC = () => {
  const navigate = useNavigate();
  const { user: currentUser } = useAuthorization();
  const { departments, loading, deleteDepartment, fetchDepartments } =
    useDepartmentStore();
  const [currentPage, setCurrentPage] = useState(1);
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
      // Removed handleSuccessResponse to avoid duplicate toast, and 
      // rely on store's alert. The store handles the confirmation dialog.
    } catch (error) {
      handleErrorResponse("Department", "delete", error);
    }
  };

  const sortedDepartments = useMemo(
    () => [...departments].sort((a, b) => b.id - a.id),
    [departments],
  );
  const pagination = paginateRows(sortedDepartments, currentPage);
  const pageDepartments = pagination.rows;

  return (
    <>
      <PageBreadcrumb
        name="Department Management"
        title="Department Management"
        breadCrumbItems={["Konrix", "Departments"]}
      />

      <div className="grid lg:grid-cols-4 md:grid-cols-2 grid-cols-1 gap-6 mb-6">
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
                <i className="mgc_user_3_line text-3xl text-blue-600 dark:text-blue-400"></i>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="flex flex-wrap justify-between items-center gap-2 p-6">
          {can_add && (
            <button
              onClick={() => navigate("/management/departments/create")}
              className="btn bg-primary/20 text-sm font-medium text-primary hover:text-white hover:bg-primary"
            >
              <i className="mgc_add_circle_line me-3"></i> Add Department
            </button>
          )}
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
                  Department Name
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
              {loading ? (
                <tr>
                  <td colSpan={3} className="py-2 text-center">
                    <div className="flex flex-col items-center justify-center py-10 gap-3">
                      <i className="mgc_loading_3_line text-4xl text-primary animate-spin" />
                      <p className="text-sm text-gray-400">Loading...</p>
                    </div>
                  </td>
                </tr>
              ) : departments.length === 0 ? (
                <tr>
                  <td
                    colSpan={3}
                    className="py-4 ps-4 pe-3 text-center text-gray-500"
                  >
                    No departments found
                  </td>
                </tr>
              ) : (
                pageDepartments.map((department, index) => (
                  <tr key={department.id}>
                    <td className="whitespace-nowrap py-4 ps-4 pe-3 text-sm font-medium text-gray-900 dark:text-gray-200">
                      <b>{pagination.startIndex + index + 1}</b>
                    </td>
                    <td className="whitespace-nowrap px-3 py-4 text-sm font-medium text-gray-900 dark:text-gray-200">
                      {department.name}
                    </td>
                    <td className="whitespace-nowrap py-4 px-3 text-center text-sm font-medium">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() =>
                            navigate(
                              `/management/departments/view/${department.id}`,
                            )
                          }
                          title="View"
                          className="p-1.5 rounded-lg text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors"
                        >
                          <i className="mgc_eye_2_line text-base"></i>
                        </button>
                        {can_update && (
                          <button
                            onClick={() =>
                              navigate(
                                `/management/departments/edit/${department.id}`,
                              )
                            }
                            title="Edit"
                            className="p-1.5 rounded-lg text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/30 transition-colors"
                          >
                            <i className="mgc_edit_line text-base"></i>
                          </button>
                        )}
                        {can_delete && (
                          <button
                            onClick={() => handleDelete(department.id)}
                            title="Delete"
                            className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors"
                          >
                            <i className="mgc_delete_line text-base"></i>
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

        <PaginationControls
          currentPage={currentPage}
          totalPages={pagination.totalPages}
          startIndex={pagination.startIndex}
          totalItems={sortedDepartments.length}
          onPageChange={setCurrentPage}
        />
      </div>
    </>
  );
};

export default DepartmentManagement;
