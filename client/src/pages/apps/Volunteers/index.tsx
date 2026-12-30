import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageBreadcrumb } from "@/components";
import { useVolunteerStore } from "@/store/volunteerStore";
import { useBranchStore } from "@/store";
import { showConfirmDialog } from "@/utils/swalAlert";
import { useAuthStore } from "@/store";
import useRoleStore from "@/store/roleStore";
import type { Volunteer } from "@/interface/volunteerInterface";
import useModuleAccess from "@/hooks/useModuleAccess";

/* ── Pagination helpers (mirror UserManagement.tsx) ── */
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
      range: number[] = [],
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

/* ── Helpers ── */
const statusPill: Record<string, string> = {
  active:
    "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
  inactive: "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300",
  on_hold:
    "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  exited: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
};
const statusLabel: Record<string, string> = {
  active: "Active",
  inactive: "Inactive",
  on_hold: "On Hold",
  exited: "Exited",
};

const avatarColors = [
  "bg-blue-500",
  "bg-green-500",
  "bg-purple-500",
  "bg-orange-500",
  "bg-pink-500",
  "bg-teal-500",
  "bg-indigo-500",
  "bg-rose-500",
];
const getAvatarColor = (id?: number) =>
  !id ? "bg-gray-400" : avatarColors[id % avatarColors.length];
const getInitials = (first?: string, last?: string) => {
  const f = (first || "")[0] || "";
  const l = (last || "")[0] || "";
  return (f + l).toUpperCase() || "?";
};

/* ── Main component ── */
const VolunteersApp = () => {
  const navigate = useNavigate();
  const { volunteers, loading, fetchVolunteers, deleteVolunteer } =
    useVolunteerStore();
  const { branches, getBranches } = useBranchStore();
  const { user } = useAuthStore();
  const { roles, fetchRoles } = useRoleStore();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const { can_add, can_update, can_delete } = useModuleAccess("roles");

  // Check if logged-in user is a volunteer
  const isVolunteerUser = useMemo(() => {
    if (!user?.role_id || roles.length === 0) return false;
    const userRole = roles.find((r) => Number(r.id) === Number(user.role_id));
    return userRole?.name?.toLowerCase().includes("volunteer") ?? false;
  }, [user?.role_id, roles]);

  useEffect(() => {
    fetchRoles();
  }, [fetchRoles]);

  useEffect(() => {
    fetchVolunteers();
    getBranches();
  }, [fetchVolunteers, getBranches]);

  const filtered = useMemo(() => {
    let list = volunteers.filter((v) => {
      const fullName = `${v.first_name} ${v.last_name}`.toLowerCase();
      const matchSearch =
        !search ||
        fullName.includes(search.toLowerCase()) ||
        (v.volunteer_code || "").toLowerCase().includes(search.toLowerCase()) ||
        (v.mobile || "").includes(search) ||
        (v.email || "").toLowerCase().includes(search.toLowerCase());
      const matchStatus = !statusFilter || v.status === statusFilter;
      return matchSearch && matchStatus;
    });
    return [...list].sort((a, b) => (b.id || 0) - (a.id || 0));
  }, [volunteers, search, statusFilter]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter]);

  const pagination = paginateRows(filtered, currentPage);
  const pageVolunteers = pagination.rows;

  const stats = useMemo(
    () => ({
      total: volunteers.length,
      active: volunteers.filter((v) => v.status === "active").length,
      inactive: volunteers.filter(
        (v) =>
          v.status === "inactive" ||
          v.status === "exited" ||
          v.status === "on_hold",
      ).length,
    }),
    [volunteers],
  );

  const getBranchName = (branchId?: number) => {
    if (!branchId) return "—";
    const b = branches.find((br: any) => br.id === branchId);
    return b?.name || "—";
  };

  const handleDelete = async (v: Volunteer) => {
    const confirmed = await showConfirmDialog(
      `Remove ${v.first_name} ${v.last_name}?`,
      "This action cannot be undone.",
    );
    if (confirmed.isConfirmed && v.id) {
      await deleteVolunteer(v.id, user?.id);
    }
  };

  return (
    <>
      <PageBreadcrumb
        title="Volunteers"
        name="Volunteers"
        breadCrumbItems={["Apps", "Volunteers"]}
      />

      {/* ── Stats cards (hidden for volunteer users) ── */}
      {!isVolunteerUser && (
        <div className="grid lg:grid-cols-3 md:grid-cols-2 grid-cols-1 gap-6 mb-6">
          <div className="card border-b-4 border-blue-500 dark:border-blue-400">
            <div className="p-5">
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-gray-500 text-sm dark:text-gray-400 mb-1">
                    Total Volunteers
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
          <div className="card border-b-4 border-green-500 dark:border-green-400">
            <div className="p-5">
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-gray-500 text-sm dark:text-gray-400 mb-1">
                    Active
                  </p>
                  <h3 className="text-3xl font-bold text-gray-800 dark:text-gray-100">
                    {stats.active}
                  </h3>
                </div>
                <div className="w-14 h-14 rounded-2xl inline-flex items-center justify-center bg-green-100 dark:bg-green-900/50">
                  <i className="mgc_check_circle_line text-3xl text-green-600 dark:text-green-400"></i>
                </div>
              </div>
            </div>
          </div>
          <div className="card border-b-4 border-red-500 dark:border-red-400">
            <div className="p-5">
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-gray-500 text-sm dark:text-gray-400 mb-1">
                    Inactive / Exited
                  </p>
                  <h3 className="text-3xl font-bold text-gray-800 dark:text-gray-100">
                    {stats.inactive}
                  </h3>
                </div>
                <div className="w-14 h-14 rounded-2xl inline-flex items-center justify-center bg-red-100 dark:bg-red-900/50">
                  <i className="mgc_user_remove_line text-3xl text-red-600 dark:text-red-400"></i>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Table card ── */}
      <div className="card">
        {/* Toolbar (hidden for volunteer users) */}
        {!isVolunteerUser && (
          <div className="flex flex-wrap justify-between items-center gap-3 px-6 pt-6 pb-4 border-b border-gray-200 dark:border-gray-700">
            {can_add && (
              <button
                onClick={() => navigate("/apps/volunteers/create")}
                className="btn bg-primary/20 text-sm font-medium text-primary hover:text-white hover:bg-primary"
              >
                <i className="mgc_add_circle_line me-3"></i> Register Volunteer
              </button>
            )}
            <div className="flex flex-wrap gap-3 items-center">
              {/* Status filter */}
              <div className="relative">
                <i className="mgc_filter_line absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm pointer-events-none"></i>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="pl-8 pr-8 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-sm text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary appearance-none cursor-pointer"
                >
                  <option value="">All Status ({volunteers.length})</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="on_hold">On Hold</option>
                  <option value="exited">Exited</option>
                </select>
                <i className="mgc_down_line absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs pointer-events-none"></i>
              </div>
              {/* Search */}
              <div className="relative">
                <i className="mgc_search_line absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm pointer-events-none"></i>
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search volunteer…"
                  className="pl-8 pr-8 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-sm text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary w-52"
                />
                {search && (
                  <button
                    onClick={() => setSearch("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-xs"
                  >
                    <i className="mgc_close_line"></i>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Table */}
        <div className="relative overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-800/60">
              <tr className="border-b border-gray-200 dark:border-gray-700">
                <th className="py-3 ps-5 pe-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400 w-12">
                  #
                </th>
                <th className="px-3 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                  Code
                </th>
                <th className="px-3 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                  Volunteer
                </th>
                <th className="px-3 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                  Mobile
                </th>
                <th className="px-3 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                  Branch
                </th>
                <th className="px-3 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                  Joined
                </th>
                <th className="px-3 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                  Status
                </th>
                <th className="px-3 py-3 text-center text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center">
                    <div className="flex flex-col items-center gap-2 text-gray-400">
                      <i className="mgc_loading_4_line text-3xl animate-spin"></i>
                      <span className="text-sm">Loading volunteers…</span>
                    </div>
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center">
                    <div className="flex flex-col items-center gap-2 text-gray-400">
                      <i className="mgc_user_3_line text-4xl"></i>
                      <span className="text-sm">
                        {search || statusFilter
                          ? "No volunteers match your filters."
                          : "No volunteers registered yet."}
                      </span>
                    </div>
                  </td>
                </tr>
              ) : (
                pageVolunteers.map((v, idx) => (
                  <tr
                    key={v.id}
                    className="border-b border-gray-100 dark:border-gray-700/60 hover:bg-gray-50 dark:hover:bg-gray-800/40 transition-colors"
                  >
                    <td className="py-3.5 ps-5 pe-3 text-sm font-semibold text-gray-400 dark:text-gray-500">
                      {pagination.startIndex + idx + 1}
                    </td>
                    <td className="px-3 py-3.5 text-sm font-mono text-gray-600 dark:text-gray-400">
                      {v.volunteer_code || "—"}
                    </td>
                    <td className="px-3 py-3.5">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0 ${getAvatarColor(v.id)}`}
                        >
                          {getInitials(v.first_name, v.last_name)}
                        </div>
                        <div>
                          <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                            {v.first_name} {v.last_name}
                          </span>
                          {v.email && (
                            <div className="text-xs text-gray-400 dark:text-gray-500">
                              {v.email}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3.5 text-sm text-gray-500 dark:text-gray-400">
                      {v.mobile || "—"}
                    </td>
                    <td className="px-3 py-3.5 text-sm text-gray-500 dark:text-gray-400">
                      {v.branch_name || getBranchName(v.branch_id ?? undefined)}
                    </td>
                    <td className="px-3 py-3.5 text-sm text-gray-500 dark:text-gray-400">
                      {v.joining_date
                        ? new Date(v.joining_date).toLocaleDateString("en-IN")
                        : "—"}
                    </td>
                    <td className="px-3 py-3.5">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${statusPill[v.status || ""] ||
                          "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300"
                          }`}
                      >
                        {statusLabel[v.status || ""] || v.status || "—"}
                      </span>
                    </td>
                    <td className="px-3 py-3.5 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() =>
                            navigate(`/apps/volunteers/detail?id=${v.id}`)
                          }
                          className="p-1.5 rounded-lg text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors"
                          title="View"
                        >
                          <i className="mgc_eye_2_line text-base"></i>
                        </button>
                        {can_update && (
                          <button
                            onClick={() =>
                              navigate(`/apps/volunteers/create?id=${v.id}`)
                            }
                            className="p-1.5 rounded-lg text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/30 transition-colors"
                            title="Edit"
                          >
                            <i className="mgc_edit_line text-base"></i>
                          </button>
                        )}
                        {can_delete && (
                          <button
                            onClick={() => handleDelete(v)}
                            className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors"
                            title="Remove"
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
          totalItems={filtered.length}
          onPageChange={setCurrentPage}
        />
      </div>
    </>
  );
};

export default VolunteersApp;
