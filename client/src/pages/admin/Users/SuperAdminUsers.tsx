import React, { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import useAdminUserStore, { GlobalUser } from "@/store/adminUserStore";
import useRoleStore from "@/store/roleStore";
import useUserStore from "@/store/userStore";
import { PageBreadcrumb, PaginationControls } from "@/components";
import { formatDistanceToNow } from "date-fns";
import Swal from "sweetalert2";
import { showConfirmDialog } from "@/utils/swalAlert";

const ITEMS_PER_PAGE = 10;

const AVATAR_COLORS = [
  { bg: "#EBF5FF", color: "#1E40AF" },
  { bg: "#F3E8FF", color: "#6B21A8" },
  { bg: "#ECFDF5", color: "#065F46" },
  { bg: "#FFFBEB", color: "#92400E" },
  { bg: "#FEF2F2", color: "#991B1B" },
  { bg: "#EFF6FF", color: "#1D4ED8" },
];

export const SuperAdminUsers: React.FC = () => {
  const navigate = useNavigate();
  const {
    globalUsers,
    loading,
    fetchGlobalUsers,
    impersonateUser,
    sendPasswordReset,
    updateUserStatus,
  } = useAdminUserStore();

  const { roles, fetchRoles } = useRoleStore();
  const { updateUser, deleteUser } = useUserStore();

  const [search, setSearch] = useState("");
  const [activeRoleFilter, setActiveRoleFilter] = useState<string>("All");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    fetchGlobalUsers(true);
    fetchRoles(true, true); // Fetch super admin roles
  }, []);

  // Stats calculation
  const stats = useMemo(() => {
    const total = globalUsers.length;
    const active = globalUsers.filter((u) => u.status === true || Number(u.status) === 1).length;
    const suspended = total - active;
    const roleCount = new Set(globalUsers.map((u) => u.role_name || u.role_id)).size;

    return { total, active, suspended, roleCount };
  }, [globalUsers]);

  // Unique roles for filter tabs
  const roleFilters = useMemo(() => {
    const roleNames = Array.from(
      new Set(globalUsers.map((u) => u.role_name).filter((name): name is string => Boolean(name)))
    );
    return ["All", ...roleNames];
  }, [globalUsers]);

  // Filtered users
  const filteredUsers = useMemo(() => {
    let list = globalUsers;

    if (activeRoleFilter !== "All") {
      list = list.filter((u) => u.role_name === activeRoleFilter);
    }

    if (statusFilter !== "All") {
      const isAct = statusFilter === "Active";
      list = list.filter((u) => (isAct ? (u.status === true || Number(u.status) === 1) : (!u.status || Number(u.status) === 0)));
    }

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (u) =>
          (u.name && u.name.toLowerCase().includes(q)) ||
          (u.email && u.email.toLowerCase().includes(q)) ||
          (u.phone && u.phone.toLowerCase().includes(q)) ||
          (u.role_name && u.role_name.toLowerCase().includes(q))
      );
    }

    return list;
  }, [globalUsers, search, activeRoleFilter, statusFilter]);

  // Pagination
  const totalPages = Math.ceil(filteredUsers.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const paginatedUsers = useMemo(() => {
    return filteredUsers.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [filteredUsers, startIndex]);

  const handleRoleChange = async (userId: number, newRoleId: number) => {
    try {
      await updateUser(userId, { role_id: newRoleId });
      await fetchGlobalUsers(true);
    } catch (e: any) {
      console.error("Failed to update role:", e);
    }
  };

  const handleDeleteUser = async (user: GlobalUser) => {
    const confirm = await showConfirmDialog(
      "Delete Super Admin User?",
      `Are you sure you want to delete ${user.name}? This action cannot be undone.`
    );
    if (!confirm.isConfirmed) return;

    try {
      await deleteUser(user.id);
      await fetchGlobalUsers(true);
      Swal.fire("Deleted!", "User has been deleted.", "success");
    } catch (e: any) {
      Swal.fire("Error", e.message || "Failed to delete user", "error");
    }
  };

  const formatLastLogin = (dateString?: Date | string | null) => {
    if (!dateString) return "Never";
    try {
      return formatDistanceToNow(new Date(dateString), { addSuffix: true });
    } catch (e) {
      return "Unknown";
    }
  };

  const getInitials = (name: string) => {
    if (!name) return "?";
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <>
      <PageBreadcrumb
        name="Super Admin Users"
        title="Super Admin Users"
        breadCrumbItems={["Super Admin", "Users"]}
      />

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-6">
        <div className="card border-b-4 border-blue-500 dark:border-blue-400">
          <div className="p-5 flex items-center justify-between">
            <div>
              <p className="text-gray-500 dark:text-gray-400 text-xs font-semibold uppercase tracking-wider mb-1">
                Total Super Admins
              </p>
              <h3 className="text-2xl font-bold text-gray-800 dark:text-gray-100">
                {stats.total}
              </h3>
            </div>
            <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center text-blue-600 dark:text-blue-400">
              <i className="mgc_user_shield_2_line text-2xl"></i>
            </div>
          </div>
        </div>

        <div className="card border-b-4 border-emerald-500 dark:border-emerald-400">
          <div className="p-5 flex items-center justify-between">
            <div>
              <p className="text-gray-500 dark:text-gray-400 text-xs font-semibold uppercase tracking-wider mb-1">
                Active Accounts
              </p>
              <h3 className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                {stats.active}
              </h3>
            </div>
            <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-900/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <i className="mgc_check_circle_line text-2xl"></i>
            </div>
          </div>
        </div>

        <div className="card border-b-4 border-rose-500 dark:border-rose-400">
          <div className="p-5 flex items-center justify-between">
            <div>
              <p className="text-gray-500 dark:text-gray-400 text-xs font-semibold uppercase tracking-wider mb-1">
                Suspended Accounts
              </p>
              <h3 className="text-2xl font-bold text-rose-600 dark:text-rose-400">
                {stats.suspended}
              </h3>
            </div>
            <div className="w-12 h-12 rounded-xl bg-rose-50 dark:bg-rose-900/30 flex items-center justify-center text-rose-600 dark:text-rose-400">
              <i className="mgc_forbid_line text-2xl"></i>
            </div>
          </div>
        </div>

        <div className="card border-b-4 border-purple-500 dark:border-purple-400">
          <div className="p-5 flex items-center justify-between">
            <div>
              <p className="text-gray-500 dark:text-gray-400 text-xs font-semibold uppercase tracking-wider mb-1">
                Assigned Roles
              </p>
              <h3 className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                {stats.roleCount}
              </h3>
            </div>
            <div className="w-12 h-12 rounded-xl bg-purple-50 dark:bg-purple-900/30 flex items-center justify-center text-purple-600 dark:text-purple-400">
              <i className="mgc_tree_line text-2xl"></i>
            </div>
          </div>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="card overflow-hidden">
        {/* Toolbar Header */}
        <div className="p-5 border-b border-gray-200 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/50">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            {/* Role Filter Chips */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0 hide-scrollbar">
              <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 whitespace-nowrap mr-1">
                Role:
              </span>
              {roleFilters.map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => {
                    setActiveRoleFilter(role);
                    setCurrentPage(1);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap ${
                    activeRoleFilter === role
                      ? "bg-primary text-white shadow-xs"
                      : "bg-white dark:bg-gray-700 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-600"
                  }`}
                >
                  {role}
                </button>
              ))}
            </div>

            {/* Search & Actions */}
            <div className="flex flex-wrap items-center gap-3">
              {/* Status filter */}
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="form-select text-xs h-9 py-1 px-3 rounded-lg border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200"
              >
                <option value="All">All Status</option>
                <option value="Active">Active</option>
                <option value="Suspended">Suspended</option>
              </select>

              {/* Search input */}
              <div className="relative min-w-[200px] max-w-xs">
                <i className="mgc_search_line absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search name, email..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="form-input pl-9 pr-8 text-xs h-9 w-full rounded-lg"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch("");
                      setCurrentPage(1);
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-xs"
                  >
                    <i className="mgc_close_line" />
                  </button>
                )}
              </div>

              {/* Refresh Button */}
              <button
                type="button"
                onClick={() => fetchGlobalUsers(true)}
                title="Refresh"
                className="btn btn-sm bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-200 hover:bg-gray-50 h-9 px-3"
              >
                <i className={`mgc_refresh_line text-base ${loading ? "animate-spin" : ""}`}></i>
              </button>

              {/* Add Super Admin CTA */}
              <button
                type="button"
                onClick={() => navigate("/admin/users/create")}
                className="btn btn-primary btn-sm h-9 flex items-center gap-1.5 shadow-xs"
              >
                <i className="mgc_add_line text-base" />
                <span>Add Super Admin</span>
              </button>
            </div>
          </div>
        </div>

        {/* Table Content */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-gray-50/80 dark:bg-gray-800/80 border-b border-gray-200 dark:border-gray-700">
              <tr>
                <th className="py-3 px-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider w-12 text-center">
                  #
                </th>
                <th className="py-3 px-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  User Details
                </th>
                <th className="py-3 px-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Assigned Role
                </th>
                <th className="py-3 px-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider text-center">
                  Status
                </th>
                <th className="py-3 px-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Last Login
                </th>
                <th className="py-3 px-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider text-center">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700/60">
              {loading && globalUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <i className="mgc_loading_3_line text-4xl text-primary animate-spin" />
                      <p className="text-sm text-gray-400">Loading super admin users…</p>
                    </div>
                  </td>
                </tr>
              ) : paginatedUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <i className="mgc_user_shield_2_line text-4xl text-gray-300 dark:text-gray-600" />
                      <p className="text-sm text-gray-400">
                        {search || activeRoleFilter !== "All" || statusFilter !== "All"
                          ? "No super admin users matched your filter criteria."
                          : "No super admin users found."}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setSearch("");
                          setActiveRoleFilter("All");
                          setStatusFilter("All");
                        }}
                        className="btn btn-sm btn-light mt-1"
                      >
                        Clear Filters
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedUsers.map((user, idx) => {
                  const avatarColor =
                    AVATAR_COLORS[(user.id - 1) % AVATAR_COLORS.length] || AVATAR_COLORS[0];
                  const isActive = user.status === true || Number(user.status) === 1;

                  return (
                    <tr
                      key={user.id}
                      className="hover:bg-gray-50/70 dark:hover:bg-gray-800/50 transition-colors"
                    >
                      {/* # Index */}
                      <td className="py-3.5 px-4 text-xs text-gray-400 dark:text-gray-500 text-center">
                        {startIndex + idx + 1}
                      </td>

                      {/* User Profile */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div
                            className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 shadow-2xs"
                            style={{
                              backgroundColor: avatarColor.bg,
                              color: avatarColor.color,
                            }}
                          >
                            {getInitials(user.name)}
                          </div>
                          <div className="min-w-0">
                            <div className="font-semibold text-gray-900 dark:text-gray-100 text-sm flex items-center gap-2">
                              <span>{user.name}</span>
                              {(user as any).branch_type === "superadmin" && (
                                <span className="bg-blue-50 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 border border-blue-200 dark:border-blue-800 px-1.5 py-0.5 rounded text-[10px] font-bold">
                                  SUPERADMIN
                                </span>
                              )}
                            </div>
                            <div className="text-gray-500 dark:text-gray-400 text-xs flex items-center gap-3 mt-0.5">
                              <span className="flex items-center gap-1">
                                <i className="mgc_mail_line text-gray-400" />
                                {user.email}
                              </span>
                              {user.phone && (
                                <span className="flex items-center gap-1 hidden sm:inline-flex">
                                  <i className="mgc_phone_line text-gray-400" />
                                  {user.phone}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Assigned Role */}
                      <td className="py-3.5 px-4">
                        <div className="inline-block relative">
                          <select
                            value={user.role_id || ""}
                            onChange={(e) => handleRoleChange(user.id, Number(e.target.value))}
                            className="text-xs bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg py-1.5 pl-3 pr-7 text-gray-800 dark:text-gray-200 font-medium focus:ring-1 focus:ring-primary focus:outline-none cursor-pointer hover:border-gray-300 dark:hover:border-gray-600 appearance-none bg-[url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%23999%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.4-12.8z%22%2F%3E%3C%2Fsvg%3E')] bg-[length:9px_9px] bg-[position:right_8px_center] bg-no-repeat shadow-2xs"
                          >
                            <option value="" disabled>Select Role</option>
                            {roles.map((r) => (
                              <option key={r.id} value={r.id}>
                                {r.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4 text-center">
                        <button
                          type="button"
                          onClick={() => updateUserStatus(user.id, !isActive)}
                          title="Click to toggle status"
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold tracking-wide transition shadow-2xs ${
                            isActive
                              ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100"
                              : "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-800 hover:bg-rose-100"
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              isActive ? "bg-emerald-500 animate-pulse" : "bg-rose-500"
                            }`}
                          />
                          {isActive ? "ACTIVE" : "SUSPENDED"}
                        </button>
                      </td>

                      {/* Last Login */}
                      <td className="py-3.5 px-4">
                        <div className="text-xs text-gray-600 dark:text-gray-300 font-medium flex items-center gap-1.5">
                          <i className="mgc_time_line text-gray-400 text-sm" />
                          <span>{formatLastLogin(user.last_login_at)}</span>
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-center">
                        <div className="flex items-center justify-center gap-1">
                          {/* View */}
                          <button
                            type="button"
                            onClick={() => navigate(`/admin/users/view/${user.id}`)}
                            title="View Profile"
                            className="p-1.5 rounded-lg text-sky-600 hover:bg-sky-600 hover:text-white dark:text-sky-400 dark:hover:bg-sky-600 transition inline-flex items-center justify-center"
                          >
                            <i className="mgc_eye_2_line text-base" />
                          </button>

                          {/* Edit */}
                          <button
                            type="button"
                            onClick={() => navigate(`/admin/users/edit/${user.id}`)}
                            title="Edit User"
                            className="p-1.5 rounded-lg text-teal-600 hover:bg-teal-600 hover:text-white dark:text-teal-400 dark:hover:bg-teal-600 transition inline-flex items-center justify-center"
                          >
                            <i className="mgc_edit_line text-base" />
                          </button>

                          {/* Change Password */}
                          <button
                            type="button"
                            onClick={() => navigate(`/admin/users/change-password/${user.id}`)}
                            title="Change Password"
                            className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-600 hover:text-white dark:text-blue-400 dark:hover:bg-blue-600 transition inline-flex items-center justify-center"
                          >
                            <i className="mgc_key_2_line text-base" />
                          </button>

                          {/* Send Reset Email */}
                          <button
                            type="button"
                            onClick={() => sendPasswordReset(user.id)}
                            title="Send Password Reset Email"
                            className="p-1.5 rounded-lg text-purple-600 hover:bg-purple-600 hover:text-white dark:text-purple-400 dark:hover:bg-purple-600 transition inline-flex items-center justify-center"
                          >
                            <i className="mgc_mail_send_line text-base" />
                          </button>

                          {/* Impersonate */}
                          <button
                            type="button"
                            onClick={() => impersonateUser(user.id)}
                            title="Impersonate User"
                            className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-600 hover:text-white dark:text-amber-400 dark:hover:bg-amber-600 transition inline-flex items-center justify-center"
                          >
                            <i className="mgc_user_3_line text-base" />
                          </button>

                          {/* Delete */}
                          <button
                            type="button"
                            onClick={() => handleDeleteUser(user)}
                            title="Delete User"
                            className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-600 hover:text-white dark:text-rose-400 dark:hover:bg-rose-600 transition inline-flex items-center justify-center"
                          >
                            <i className="mgc_delete_line text-base" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        <PaginationControls
          currentPage={currentPage}
          totalPages={totalPages}
          startIndex={startIndex}
          totalItems={filteredUsers.length}
          onPageChange={setCurrentPage}
        />
      </div>
    </>
  );
};

export default SuperAdminUsers;
