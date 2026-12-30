import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import useUserStore from "@/store/userStore";
import useBranchStore from "@/store/branchStore";
import useRoleStore from "@/store/roleStore";
import useAdminUserStore from "@/store/adminUserStore";
import { useDepartmentStore } from "@/store";
import { useAuthorization } from "@/hooks/useAuthorization";
import { PageBreadcrumb, PaginationControls } from "@/components";
import { handleErrorResponse, handleSuccessResponse } from "@/utils/swalAlert";
import useModuleAccess from "@/hooks/useModuleAccess";

const ITEMS_PER_PAGE = 20;

const paginateRows = <T,>(rows: T[], page: number) => {
  const totalPages = Math.ceil(rows.length / ITEMS_PER_PAGE);
  const startIndex = (page - 1) * ITEMS_PER_PAGE;
  return {
    totalPages,
    startIndex,
    rows: rows.slice(startIndex, startIndex + ITEMS_PER_PAGE),
  };
};

export const UserManagement: React.FC<{ isSuperAdminMode?: boolean }> = ({ isSuperAdminMode = false }) => {
  const navigate = useNavigate();
  const { user: currentUser } = useAuthorization();
  const { can_add, can_update, can_delete } = useModuleAccess(
    isSuperAdminMode ? "admin-users" : "users"
  );
  const { users, loading, deleteUser, fetchUsers, updateUser } = useUserStore();
  const { sendPasswordReset, updateUserStatus, impersonateUser } = useAdminUserStore();

  const { branches, getBranches } = useBranchStore();
  const { roles, fetchRoles: fetchAllRoles } = useRoleStore();
  const { departments, fetchDepartments } = useDepartmentStore();

  const activeRoles = React.useMemo(
    () => (roles || []).filter((r) => r.status !== false),
    [roles],
  );

  const [pendingRole, setPendingRole] = React.useState<string>("all");
  const [pendingBranch, setPendingBranch] = React.useState<string>("all");
  const [pendingSearchUser, setPendingSearchUser] = React.useState<string>("");
  const [pendingDateFrom, setPendingDateFrom] = React.useState<string>("");
  const [pendingDateTo, setPendingDateTo] = React.useState<string>("");
  const [activeRole, setActiveRole] = React.useState<string>("all");
  const [activeBranch, setActiveBranch] = React.useState<string>("all");
  const [activeSearchUser, setActiveSearchUser] = React.useState<string>("");
  const [activeDateFrom, setActiveDateFrom] = React.useState<string>("");
  const [activeDateTo, setActiveDateTo] = React.useState<string>("");
  const [currentPage, setCurrentPage] = useState(1);

  const branchMap = useMemo(() => {
    return new Map((branches || []).map((b) => [Number(b.id), b.name]));
  }, [branches]);

  const departmentMap = useMemo(() => {
    return new Map((departments || []).map((d) => [Number(d.id), d.name]));
  }, [departments]);

  const volunteerRoleIds = useMemo(() => {
    return new Set(
      (roles || [])
        .filter((r) => {
          const name = String(r.name || "").toLowerCase();
          return (
            name.includes("volunteer") &&
            !name.includes("coordinator") &&
            !name.includes("cordinator")
          );
        })
        .map((r) => String(r.id)),
    );
  }, [roles]);

  const allowedUsers = useMemo(() => {
    if (!currentUser) return [] as any[];
    return (users || []).filter((u: any) => {
      if (u.role_id && volunteerRoleIds.has(String(u.role_id))) return false;
      const matchedRole = roles.find((r) => String(r.id) === String(u.role_id));
      const roleName = String(
        u.role_name || u.role || matchedRole?.name || "",
      ).toLowerCase();
      if (
        roleName.includes("volunteer") &&
        !roleName.includes("coordinator") &&
        !roleName.includes("cordinator")
      ) {
        return false;
      }
      return true;
    });
  }, [users, currentUser, volunteerRoleIds, roles]);

  const stats = useMemo(
    () => ({
      total: allowedUsers.length,
      active: allowedUsers.filter(
        (u) => u && (u.status === true || Number(u.status) === 1),
      ).length,
      rolesCount: (roles || []).filter((r) => !volunteerRoleIds.has(String(r.id))).length,
      departmentsCount: (departments || []).length,
    }),
    [allowedUsers, roles, departments, volunteerRoleIds],
  );

  useEffect(() => {
    useUserStore.setState({ users: [] });
    
    Promise.all([
      getBranches(),
      fetchDepartments(),
      fetchAllRoles(true, isSuperAdminMode),
      fetchUsers(1, 99999, true, null, isSuperAdminMode),
    ]).then(([, , , payload]) => {
      if ((payload as any)?.rows || (payload as any)?.length) setCurrentPage(1);
    }).catch(() => { });
  }, []);

  const handleDelete = async (id: number) => {
    try {
      const deleted = await deleteUser(id);
      if (deleted) handleSuccessResponse("User", "deleted", null);
    } catch (error) {
      handleErrorResponse("User", "delete", error);
    }
  };

  const getInitials = (name: string) =>
    name
      ? name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
      : "?";

  const flattenedRoles = React.useMemo(() => {
    let list = (activeRoles || []).filter((r) => !volunteerRoleIds.has(String(r.id)));
    return [...list].sort((a, b) => (a.name || "").localeCompare(b.name || ""));
  }, [activeRoles, volunteerRoleIds]);

  React.useEffect(() => {
    if (pendingRole === "all" || pendingRole === "__unassigned") return;
    if (!flattenedRoles.some((r) => String(r.id) === pendingRole))
      setPendingRole("all");
  }, [flattenedRoles, pendingRole]);

  const filteredUsers = useMemo(() => {
    let list = allowedUsers;
    if (activeRole === "__unassigned") list = list.filter((u) => !u.role_id);
    else if (activeRole !== "all")
      list = list.filter((u) => String(u.role_id) === activeRole);

    if (activeBranch !== "all") {
      list = list.filter((u) => String(u.branch_id) === activeBranch);
    }

    if (activeSearchUser.trim()) {
      const q = activeSearchUser.trim().toLowerCase();
      list = list.filter(
        (u) =>
          (u.name && u.name.toLowerCase().includes(q)) ||
          (u.email && u.email.toLowerCase().includes(q)) ||
          (u.phone && u.phone.toLowerCase().includes(q)),
      );
    }
    if (activeDateFrom) {
      list = list.filter((u) => {
        const cd = u.created_at ? String(u.created_at).slice(0, 10) : null;
        return cd && cd >= activeDateFrom;
      });
    }
    if (activeDateTo) {
      list = list.filter((u) => {
        const cd = u.created_at ? String(u.created_at).slice(0, 10) : null;
        return cd && cd <= activeDateTo;
      });
    }
    // We shouldn't filter out suspended users in Super Admin Mode so we can see and activate them
    if (!isSuperAdminMode) {
      list = list.filter(
        (u) => u && (u.status === true || Number(u.status) === 1),
      );
    }
    return [...list].sort((a, b) => b.id - a.id);
  }, [
    allowedUsers,
    activeRole,
    activeBranch,
    activeSearchUser,
    activeDateFrom,
    activeDateTo,
    isSuperAdminMode,
  ]);

  const handleSearchClick = () => {
    setActiveRole(pendingRole);
    setActiveBranch(pendingBranch);
    setActiveSearchUser(pendingSearchUser);
    setActiveDateFrom(pendingDateFrom);
    setActiveDateTo(pendingDateTo);
    setCurrentPage(1);
  };

  const pagination = paginateRows(filteredUsers, currentPage);
  const pageUsers = pagination.rows;

  const showUserIdColumn = filteredUsers.some(
    (u) =>
      u &&
      u.user_id !== undefined &&
      u.user_id !== null &&
      String(u.user_id).trim() !== "",
  );

  return (
    <>
      <PageBreadcrumb
        name="User Management"
        title="User Management"
        breadCrumbItems={["Management", "Users"]}
      />

      {/* Top Cards */}
      <div className="grid lg:grid-cols-3 md:grid-cols-2 grid-cols-1 gap-6 mb-6">
        <div className="card border-b-4 border-blue-500 dark:border-blue-400">
          <div className="p-5">
            <div className="flex justify-between items-center">
              <div>
                <p className="text-gray-500 text-sm dark:text-gray-400 mb-1">
                  Total Users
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

        <div className="card border-b-4 border-red-500 dark:border-red-400">
          <div className="p-5">
            <div className="flex justify-between items-center">
              <div>
                <p className="text-gray-500 text-sm dark:text-gray-400 mb-1">
                  Total Roles
                </p>
                <h3 className="text-3xl font-bold text-gray-800 dark:text-gray-100">
                  {flattenedRoles.length}
                </h3>
              </div>
              <div className="w-14 h-14 rounded-2xl inline-flex items-center justify-center bg-red-100 dark:bg-red-900/50">
                <i className="mgc_user_3_line text-3xl text-red-600 dark:text-red-400"></i>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="p-5 border-b border-gray-200 dark:border-gray-700">
          <div className="flex flex-wrap items-center justify-between gap-4">
            {can_add && (
              <button
                onClick={() => navigate(isSuperAdminMode ? "/admin/users/create" : "/management/users/create")}
                className="btn btn-primary"
              >
                <i className="mgc_add_line text-base" />
                <span>Add User</span>
              </button>
            )}

            <div className="flex flex-wrap items-center gap-3 flex-1 justify-end">
              <div className="relative min-w-[200px] max-w-xs">
                <i className="mgc_search_line absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm pointer-events-none" />
                <input
                  type="text"
                  value={pendingSearchUser}
                  onChange={(e) => setPendingSearchUser(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleSearchClick();
                    }
                  }}
                  placeholder="Search name, email, phone..."
                  className="form-input pl-9 pr-8 text-xs h-9 w-full rounded-lg"
                />
              </div>

              {!isSuperAdminMode && (branches || []).length > 0 && (
                <div className="relative min-w-[150px]">
                  <select
                    value={pendingBranch}
                    onChange={(e) => {
                      setPendingBranch(e.target.value);
                      setActiveBranch(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="form-select text-xs h-9 w-full rounded-lg"
                  >
                    <option value="all">All Branches</option>
                    {(branches || []).map((b) => (
                      <option key={b.id} value={String(b.id)}>{b.name}</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="relative min-w-[160px]">
                <select
                  value={pendingRole}
                  onChange={(e) => {
                    setPendingRole(e.target.value);
                    setActiveRole(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="form-select text-xs h-9 w-full rounded-lg"
                >
                  <option value="all">All Roles</option>
                  {flattenedRoles.map((r) => (
                    <option key={r.id} value={String(r.id)}>{r.name}</option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1.5">
                <input
                  type="date"
                  value={pendingDateFrom}
                  onChange={(e) => setPendingDateFrom(e.target.value)}
                  className="form-input text-xs h-9 rounded-lg w-32"
                />
                <span className="text-gray-400 text-xs">-</span>
                <input
                  type="date"
                  value={pendingDateTo}
                  onChange={(e) => setPendingDateTo(e.target.value)}
                  className="form-input text-xs h-9 rounded-lg w-32"
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSearchClick}
                  className="btn btn-sm btn-light"
                >
                  <i className="mgc_search_line text-xs" />
                  <span>Search</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPendingRole("all");
                    setActiveRole("all");
                    setPendingBranch("all");
                    setActiveBranch("all");
                    setPendingSearchUser("");
                    setActiveSearchUser("");
                    setPendingDateFrom("");
                    setPendingDateTo("");
                    setActiveDateFrom("");
                    setActiveDateTo("");
                    setCurrentPage(1);
                  }}
                  className="btn btn-sm btn-light"
                >
                  <i className="mgc_refresh_line text-xs" />
                  <span>Reset</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="relative overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-gray-50/75 dark:bg-gray-900/50 border-b border-gray-200/80 dark:border-gray-700">
              <tr>
                <th className="py-3.5 ps-6 pe-3 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 w-12">#</th>
                {showUserIdColumn && (
                  <th className="px-3 py-3.5 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">User ID</th>
                )}
                <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">User</th>
                <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">Contact</th>
                <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">Role</th>
                {!isSuperAdminMode && <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">Department / Branch</th>}
                <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">Joined Date</th>
                <th className="px-6 py-3.5 text-right text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700/60 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={showUserIdColumn ? (isSuperAdminMode ? 7 : 8) : (isSuperAdminMode ? 6 : 7)} className="py-16 text-center">
                    <div className="flex flex-col items-center gap-2 text-gray-400">
                      <div className="animate-spin rounded-full h-7 w-7 border-2 border-primary border-t-transparent" />
                      <span className="text-xs font-medium">Loading user records...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={showUserIdColumn ? (isSuperAdminMode ? 7 : 8) : (isSuperAdminMode ? 6 : 7)} className="py-16 text-center">
                    <div className="flex flex-col items-center gap-2 text-gray-400">
                      <i className="mgc_user_3_line text-3xl" />
                      <p className="text-sm font-medium text-gray-500 dark:text-gray-400">No users found</p>
                    </div>
                  </td>
                </tr>
              ) : (
                pageUsers.map((user, idx) => {
                  const userRole = roles.find((r) => r.id === user.role_id);
                  const branchName = user.branch_id ? branchMap.get(Number(user.branch_id)) : null;
                  const deptName = user.department_id ? departmentMap.get(Number(user.department_id)) : null;
                  return (
                    <tr key={user.id} className="hover:bg-gray-50/60 dark:hover:bg-gray-700/30 transition-colors">
                      <td className="py-3.5 ps-6 pe-3 font-medium text-xs text-gray-400">{pagination.startIndex + idx + 1}</td>
                      {showUserIdColumn && (
                        <td className="px-3 py-3.5">
                          {user.user_id ? (
                            <button type="button" onClick={() => navigate(isSuperAdminMode ? `/admin/users/view/${user.id}` : `/management/users/view/${user.id}`)} className="font-mono text-xs font-medium px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:text-primary transition">{`USR-${String(user.user_id)}`}</button>
                          ) : <span className="text-gray-400 text-xs">-</span>}
                        </td>
                      )}
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          {user.profile_img ? (
                            <img src={user.profile_img} alt={user.name} className="w-8 h-8 rounded-lg object-cover border border-gray-200 dark:border-gray-700 shrink-0" />
                          ) : (
                            <div className="w-8 h-8 rounded-lg bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 flex items-center justify-center font-semibold text-xs shrink-0">{getInitials(user.name)}</div>
                          )}
                          <div className="min-w-0">
                            <button type="button" onClick={() => navigate(isSuperAdminMode ? `/admin/users/view/${user.id}` : `/management/users/view/${user.id}`)} className="text-sm font-medium text-gray-900 dark:text-gray-100 hover:text-primary">{user.name}</button>
                            <span className="block text-xs text-gray-500">{user.email}</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-gray-600 dark:text-gray-300">{user.phone || <span className="text-gray-400">-</span>}</td>
                      <td className="px-4 py-3.5">
                        {userRole ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300">{userRole.name}</span>
                        ) : <span className="text-gray-400 text-xs">Unassigned</span>}
                      </td>
                      {!isSuperAdminMode && <td className="px-4 py-3.5">
                        <div className="space-y-0.5 text-xs">
                          {deptName && <div className="font-medium text-gray-800 dark:text-gray-200">{deptName}</div>}
                          {branchName && <div className="text-gray-500 dark:text-gray-400">{branchName}</div>}
                          {!deptName && !branchName && <span className="text-gray-400">-</span>}
                        </div>
                      </td>}
                      <td className="px-4 py-3.5 text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">
                        {user.created_at ? new Date(user.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "-"}
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {isSuperAdminMode && (
                            <>
                              <button
                                type="button"
                                onClick={() => impersonateUser(Number(user.id))}
                                className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-600 hover:text-white dark:text-amber-400 dark:hover:bg-amber-600 transition inline-flex items-center justify-center"
                                title="Impersonate User"
                              >
                                <i className="mgc_user_3_line text-base" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  navigate(
                                    isSuperAdminMode
                                      ? `/admin/users/change-password/${user.id}`
                                      : `/management/users/change-password/${user.id}`
                                  )
                                }
                                className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-600 hover:text-white dark:text-blue-400 dark:hover:bg-blue-600 transition inline-flex items-center justify-center"
                                title="Change Password"
                              >
                                <i className="mgc_lock_line text-base" />
                              </button>
                              <button
                                type="button"
                                onClick={() => sendPasswordReset(Number(user.id))}
                                className="p-1.5 rounded-lg text-purple-600 hover:bg-purple-600 hover:text-white dark:text-purple-400 dark:hover:bg-purple-600 transition inline-flex items-center justify-center"
                                title="Send Password Reset Email"
                              >
                                <i className="mgc_mail_send_line text-base" />
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  const success = await updateUserStatus(
                                    Number(user.id),
                                    !(user.status === true || Number(user.status) === 1)
                                  );
                                  if (success) fetchUsers(1, 99999, true, null, isSuperAdminMode);
                                }}
                                className={`p-1.5 rounded-lg transition inline-flex items-center justify-center ${
                                  user.status === true || Number(user.status) === 1
                                    ? "text-rose-600 hover:bg-rose-600 hover:text-white dark:text-rose-400 dark:hover:bg-rose-600"
                                    : "text-emerald-600 hover:bg-emerald-600 hover:text-white dark:text-emerald-400 dark:hover:bg-emerald-600"
                                }`}
                                title={
                                  user.status === true || Number(user.status) === 1
                                    ? "Suspend User"
                                    : "Activate User"
                                }
                              >
                                <i
                                  className={
                                    user.status === true || Number(user.status) === 1
                                      ? "mgc_pause_circle_line text-base"
                                      : "mgc_play_circle_line text-base"
                                  }
                                />
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              navigate(
                                isSuperAdminMode
                                  ? `/admin/users/view/${user.id}`
                                  : `/management/users/view/${user.id}`
                              )
                            }
                            className="p-1.5 rounded-lg text-sky-600 hover:bg-sky-600 hover:text-white dark:text-sky-400 dark:hover:bg-sky-600 transition inline-flex items-center justify-center"
                            title="View"
                          >
                            <i className="mgc_eye_2_line text-base" />
                          </button>
                          {can_update && !volunteerRoleIds.has(user.role_id) && (
                            <button
                              type="button"
                              onClick={() =>
                                navigate(
                                  isSuperAdminMode
                                    ? `/admin/users/edit/${user.id}`
                                    : `/management/users/edit/${user.id}`
                                )
                              }
                              className="p-1.5 rounded-lg text-teal-600 hover:bg-teal-600 hover:text-white dark:text-teal-400 dark:hover:bg-teal-600 transition inline-flex items-center justify-center"
                              title="Edit"
                            >
                              <i className="mgc_edit_line text-base" />
                            </button>
                          )}
                          {can_delete && (
                            <button
                              type="button"
                              onClick={() => handleDelete(user.id)}
                              className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-600 hover:text-white dark:text-rose-400 dark:hover:bg-rose-600 transition inline-flex items-center justify-center"
                              title="Delete"
                            >
                              <i className="mgc_delete_line text-base" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer Pagination */}
        <PaginationControls
          currentPage={currentPage}
          totalPages={pagination.totalPages}
          startIndex={pagination.startIndex}
          totalItems={filteredUsers.length}
          itemsPerPage={ITEMS_PER_PAGE}
          onPageChange={setCurrentPage}
        />
      </div>
    </>
  );
};

export default UserManagement;

