import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import useRoleStore from "@/store/roleStore";
import { useAuthorization } from "@/hooks/useAuthorization";
import { PageBreadcrumb } from "@/components";
import {
  handleErrorResponse,
  handleSuccessResponse,
  showConfirmDialog,
  showInfoAlert,
} from "@/utils/swalAlert";
import { Role, RoleNode, FlatRole } from "@/interface/roleInterface";
import useModuleAccess from "@/hooks/useModuleAccess";
import { AVATAR_COLORS, LEVEL_STYLES, BRANCH_STYLES } from "./style";

// ─── Constants ────────────────────────────────────────────────────────────────

const ITEMS_PER_PAGE = 10;

// ─── Helpers ──────────────────────────────────────────────────────────────────

const getInitials = (name: string) =>
  name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

const getLevelStyle = (depth: number) =>
  LEVEL_STYLES[Math.min(depth, 4)] ?? LEVEL_STYLES[4];

const getBranchStyle = (branchType?: string) =>
  BRANCH_STYLES[branchType as keyof typeof BRANCH_STYLES] ??
  BRANCH_STYLES["HQ"];

const isProtectedRole = (role: Role) => {
  const name = String(role.name || "").toLowerCase().trim();
  const isVolunteer =
    name.includes("volunteer") &&
    !name.includes("coordinator") &&
    !name.includes("cordinator");
  // Protect core system role IDs (1 and 10), volunteer roles, and root Admin roles
  return isVolunteer || Number(role.id) === 1 || Number(role.id) === 10 || (role.parent_role_id === null && name === "admin");
};

const buildRoleTree = (flatRoles: Role[]): RoleNode[] => {
  const byId: Record<number, RoleNode> = {};
  flatRoles.forEach((r) => (byId[r.id] = { ...r, children: [] }));
  const roots: RoleNode[] = [];
  flatRoles.forEach((r) => {
    const parentId = r.parent_role_id ? Number(r.parent_role_id) : null;
    if (parentId && parentId !== Number(r.id) && byId[parentId]) {
      byId[parentId].children.push(byId[r.id]);
    } else {
      roots.push(byId[r.id]);
    }
  });
  return roots;
};

const flattenWithDepth = (
  nodes: RoleNode[],
  collapsed: Set<number>,
  depth = 0,
  lastChild: boolean[] = [],
  out: FlatRole[] = [],
): FlatRole[] => {
  nodes.forEach((n, i) => {
    const isLast = i === nodes.length - 1;
    out.push({
      ...n,
      __depth: depth,
      __isLast: isLast,
      __lastChild: [...lastChild, isLast],
    });
    if (n.children.length && !collapsed.has(n.id)) {
      flattenWithDepth(
        n.children,
        collapsed,
        depth + 1,
        [...lastChild, isLast],
        out,
      );
    }
  });
  return out;
};

const getMaxDepth = (nodes: RoleNode[], depth = 0): number => {
  if (!nodes.length) return depth - 1;
  return Math.max(...nodes.map((n) => getMaxDepth(n.children, depth + 1)));
};

// ─── Sub-components ───────────────────────────────────────────────────────────

const StatCard = ({
  label,
  value,
  icon,
  borderColor,
  iconBg,
  iconColor,
}: {
  label: string;
  value: string | number;
  icon: string;
  borderColor: string;
  iconBg: string;
  iconColor: string;
}) => (
  <div className={`card border-b-4 ${borderColor}`}>
    <div className="p-5 flex items-center justify-between">
      <div>
        <p className="text-gray-500 text-sm dark:text-gray-400 mb-1">{label}</p>
        <h3 className="text-3xl font-bold text-gray-800 dark:text-gray-100">
          {value}
        </h3>
      </div>
      <div
        className="w-14 h-14 rounded-2xl inline-flex items-center justify-center"
        style={{ background: iconBg }}
      >
        <i className={`${icon} text-3xl`} style={{ color: iconColor }} />
      </div>
    </div>
  </div>
);

const TreeConnectors = ({
  depth,
  lastChild,
  isLast,
}: {
  depth: number;
  lastChild: boolean[];
  isLast: boolean;
}) => {
  if (depth === 0) return null;
  return (
    <>
      {Array.from({ length: depth - 1 }).map((_, d) => (
        <div
          key={d}
          style={{
            width: 22,
            flexShrink: 0,
            position: "relative",
            alignSelf: "stretch",
          }}
        >
          {!lastChild[d] && (
            <div
              style={{
                position: "absolute",
                left: 10,
                top: 0,
                bottom: 0,
                width: 1.5,
                background: "var(--border-color, #d1d5db)",
              }}
            />
          )}
        </div>
      ))}
      <div
        style={{
          width: 22,
          flexShrink: 0,
          position: "relative",
          alignSelf: "stretch",
        }}
      >
        <div
          style={{
            position: "absolute",
            left: 10,
            top: 0,
            height: "50%",
            width: 1.5,
            background: "var(--border-color, #d1d5db)",
          }}
        />
        {!isLast && (
          <div
            style={{
              position: "absolute",
              left: 10,
              top: "50%",
              bottom: 0,
              width: 1.5,
              background: "var(--border-color, #d1d5db)",
            }}
          />
        )}
        <div
          style={{
            position: "absolute",
            left: 10,
            top: "50%",
            width: 12,
            height: 1.5,
            background: "var(--border-color, #d1d5db)",
          }}
        />
      </div>
    </>
  );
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
  const getPageNumbers = () => {
    const delta = 1;
    const range: number[] = [];
    const result: (number | string)[] = [];
    let l: number | undefined;
    for (let i = 1; i <= totalPages; i++) {
      if (
        i === 1 ||
        i === totalPages ||
        (i >= currentPage - delta && i <= currentPage + delta)
      )
        range.push(i);
    }
    for (const i of range) {
      if (l) {
        if (i - l === 2) result.push(l + 1);
        else if (i - l > 2) result.push("...");
      }
      result.push(i);
      l = i;
    }
    return result;
  };

  return (
    <div className="flex justify-between items-center px-4 py-3 border-t border-gray-200 dark:border-gray-700 flex-wrap gap-2">
      <p className="text-xs text-gray-500 dark:text-gray-400">
        Showing {totalItems === 0 ? 0 : startIndex + 1}–
        {Math.min(startIndex + ITEMS_PER_PAGE, totalItems)} of {totalItems}{" "}
        entries
      </p>
      {totalPages > 1 && (
        <div className="flex gap-1">
          <button
            onClick={() => onPageChange(Math.max(1, currentPage - 1))}
            disabled={currentPage === 1}
            className="btn btn-sm disabled:opacity-40"
          >
            Previous
          </button>
          {getPageNumbers().map((page, idx) =>
            page === "..." ? (
              <span
                key={`dots-${idx}`}
                className="px-2 py-1 text-gray-400 self-center text-sm"
              >
                …
              </span>
            ) : (
              <button
                key={page}
                onClick={() => onPageChange(page as number)}
                className={`btn btn-sm ${currentPage === page
                  ? "bg-blue-600 text-white border-blue-600"
                  : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200"
                  }`}
              >
                {page}
              </button>
            ),
          )}
          <button
            onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
            disabled={currentPage === totalPages}
            className="btn btn-sm disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};

// ─── Main component ───────────────────────────────────────────────────────────

export const RoleManagement: React.FC<{ isSuperAdminMode?: boolean }> = ({ isSuperAdminMode = false }) => {
  const navigate = useNavigate();
  const { user: currentUser } = useAuthorization();
  const { roles, loading, deleteRole, fetchRoles } = useRoleStore();

  const [currentPage, setCurrentPage] = useState(1);
  const [collapsed, setCollapsed] = useState<Set<number>>(new Set());
  const [allCollapsed, setAllCollapsed] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const { can_add, can_update, can_delete } = useModuleAccess(
    isSuperAdminMode ? "admin-roles" : "roles"
  );

  useEffect(() => {
    fetchRoles(true, isSuperAdminMode);
  }, [isSuperAdminMode]);

  // ── Tree helpers ──────────────────────────────────────────────────────────

  const roleTree = useMemo(
    () => buildRoleTree([...roles].sort((a, b) => a.id - b.id)),
    [roles],
  );

  const hasChildren = (id: number) =>
    roles.some((r) => r.parent_role_id === id);

  const flatRoles = useMemo(() => {
    const flat = flattenWithDepth(roleTree, collapsed);
    if (!searchQuery.trim()) return flat;
    const q = searchQuery.toLowerCase();
    return flat.filter(
      (r) =>
        (r.name || "").toLowerCase().includes(q) ||
        String(r.role_id || r.id || "")
          .toLowerCase()
          .includes(q) ||
        (r.description || "").toLowerCase().includes(q),
    );
  }, [roleTree, collapsed, searchQuery]);

  const maxDepth = useMemo(() => getMaxDepth(roleTree), [roleTree]);

  // ── Stats ─────────────────────────────────────────────────────────────────

  const stats = useMemo(
    () => ({
      total: roles.length,
      active: roles.filter((r) => r.status !== false).length,
      inactive: roles.filter((r) => r.status === false).length,
      maxDepth,
      branches: new Set(roles.map((r) => r.branch_type).filter(Boolean)).size,
    }),
    [roles, maxDepth],
  );

  // ── Pagination ────────────────────────────────────────────────────────────

  const totalPages = Math.ceil(flatRoles.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const pageRoles = flatRoles.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  // ── Actions ───────────────────────────────────────────────────────────────

  const toggleCollapse = (id: number) => {
    setCollapsed((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
    setCurrentPage(1);
  };

  const toggleAll = () => {
    if (allCollapsed) {
      setCollapsed(new Set());
      setAllCollapsed(false);
    } else {
      const parents = new Set(
        roles.filter((r) => hasChildren(r.id)).map((r) => r.id),
      );
      setCollapsed(parents);
      setAllCollapsed(true);
    }
    setCurrentPage(1);
  };

  const handleDelete = async (id: number, name: string) => {
    const targetRole = roles.find((r) => r.id === id);
    if (targetRole && isProtectedRole(targetRole)) {
      await showInfoAlert(
        "Cannot delete role",
        `Role "${name}" is a core role and cannot be deleted.`,
      );
      return;
    }
    // Prevent deleting a role that has child roles
    if (hasChildren(id)) {
      await showInfoAlert(
        "Cannot delete role",
        `Role "${name}" has child roles and cannot be deleted. Remove or reassign its children first.`,
      );
      return;
    }
    const result = await showConfirmDialog(
      "Delete Role?",
      `Are you sure you want to delete "${name}"? This action cannot be undone.`,
    );
    if (!result.isConfirmed) return;
    try {
      await deleteRole(id);
      handleSuccessResponse("Role", "deleted", null);
    } catch (error) {
      handleErrorResponse("Role", "delete", error);
    }
  };

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <>
      <PageBreadcrumb
        name="Role Management"
        title="Role Management"
        breadCrumbItems={["Management", "Roles"]}
      />

      {/* ── Stat cards ── */}
      <div className="grid lg:grid-cols-3 md:grid-cols-2 grid-cols-1 gap-6 mb-6">
        <StatCard
          label="Total Roles"
          value={stats.total}
          icon="mgc_user_shield_2_line"
          borderColor="border-blue-500 dark:border-blue-400"
          iconBg="#E6F1FB"
          iconColor="#185FA5"
        />
        <StatCard
          label="Max Depth"
          value={`L${stats.maxDepth}`}
          icon="mgc_tree_line"
          borderColor="border-amber-500 dark:border-amber-400"
          iconBg="#FAEEDA"
          iconColor="#854F0B"
        />
        <StatCard
          label="Branch Types"
          value={stats.branches}
          icon="mgc_building_1_line"
          borderColor="border-emerald-500 dark:border-emerald-400"
          iconBg="#E1F5EE"
          iconColor="#0F6E56"
        />
      </div>

      {/* ── Table card ── */}
      <div className="card overflow-hidden">
        {/* Toolbar */}
        <div className="p-5 border-b border-gray-200 dark:border-gray-700">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              {can_add && (
                <button
                  onClick={() => navigate(isSuperAdminMode ? "/admin/roles/create" : "/management/roles/create")}
                  className="btn btn-primary"
                >
                  <i className="mgc_add_line text-base" />
                  <span>Add Role</span>
                </button>
              )}
              <button
                onClick={toggleAll}
                className="btn btn-sm btn-light"
              >
                <i
                  className={
                    allCollapsed ? "mgc_expand_line" : "mgc_collapse_line"
                  }
                />
                <span>{allCollapsed ? "Expand all" : "Collapse all"}</span>
              </button>
            </div>

            {/* ── Search ── */}
            <div className="relative min-w-[200px] max-w-xs">
              <i className="mgc_search_line absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm pointer-events-none" />
              <input
                type="text"
                placeholder="Search by name..."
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
        <div className="overflow-x-auto">
          <table
            className="w-full border-collapse"
            style={{ tableLayout: "fixed" }}
          >
            <colgroup>
              <col style={{ width: 46 }} />
              <col style={{ width: 280 }} />
              <col style={{ width: 120 }} />
              <col style={{ width: 90 }} />
            </colgroup>
            <thead className="bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
              <tr>
                {["#", "Role Name", "Role ID", "Actions"].map(
                  (h, i) => (
                    <th
                      key={h}
                      className={`py-3 px-4 text-left text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400 ${i >= 3 ? "text-center" : ""
                        }`}
                    >
                      {h}
                    </th>
                  ),
                )}
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100 dark:divide-gray-700/60">
              {loading ? (
                <tr>
                  <td colSpan={4} className="py-16 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <i className="mgc_loading_3_line text-4xl text-blue-500 animate-spin" />
                      <p className="text-sm text-gray-400">Loading roles…</p>
                    </div>
                  </td>
                </tr>
              ) : flatRoles.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-16 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <i className="mgc_user_shield_2_line text-4xl text-gray-300" />
                      <p className="text-sm text-gray-400">
                        {searchQuery
                          ? `No roles found for "${searchQuery}"`
                          : "No roles found"}
                      </p>
                      {!searchQuery && (
                        <button
                          onClick={() => navigate(isSuperAdminMode ? "/admin/roles/create" : "/management/roles/create")}
                          className="btn btn-sm bg-blue-600 text-white hover:bg-blue-700 mt-1"
                        >
                          Add first role
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                pageRoles.map((role, idx) => {
                  const kids = hasChildren(role.id);
                  const isCollapsed = collapsed.has(role.id);
                  const avatarColor =
                    AVATAR_COLORS[(role.id - 1) % AVATAR_COLORS.length];


                  return (
                    <tr
                      key={role.id}
                      className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
                    >
                      {/* # */}
                      <td className="py-3 px-4 text-xs text-gray-400 dark:text-gray-500">
                        {startIndex + idx + 1}
                      </td>

                      {/* Role name with tree connectors */}
                      <td className="py-3 px-4 overflow-hidden">
                        <div
                          className="flex items-center"
                          style={{ minWidth: 0 }}
                        >
                          <TreeConnectors
                            depth={role.__depth}
                            lastChild={role.__lastChild}
                            isLast={role.__isLast}
                          />

                          {kids ? (
                            <button
                              onClick={() => toggleCollapse(role.id)}
                              title={isCollapsed ? "Expand" : "Collapse"}
                              className="w-5 h-5 rounded flex items-center justify-center border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700 flex-shrink-0 me-2 text-xs"
                            >
                              <i
                                className={
                                  isCollapsed
                                    ? "mgc_add_line"
                                    : "mgc_minus_line"
                                }
                              />
                            </button>
                          ) : (
                            <div className="w-7 flex-shrink-0" />
                          )}

                          <div className="flex items-center gap-2.5 min-w-0">
                            <div
                              className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-medium flex-shrink-0"
                              style={{
                                background: avatarColor.bg,
                                color: avatarColor.color,
                              }}
                            >
                              {getInitials(role.name)}
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-gray-800 dark:text-gray-100 truncate">
                                {role.name || role.role_id || `Role ${role.id}`}
                              </p>
                              {role.description && (
                                <p className="text-xs text-gray-400 dark:text-gray-500 truncate">
                                  {role.description}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Role ID */}
                      <td className="py-3 px-4">
                        <span className="text-xs font-mono text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded truncate block max-w-full">
                          {`ROLE-${String(role.id).padStart(3, "0")}`}
                        </span>
                      </td>



                      {/* Status removed per UX request */}

                      {/* Actions */}
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              navigate(
                                isSuperAdminMode
                                  ? `/admin/roles/view/${role.id}`
                                  : `/management/roles/view/${role.id}`
                              )
                            }
                            title="View"
                            className="p-1.5 rounded-lg text-sky-600 hover:bg-sky-600 hover:text-white dark:text-sky-400 dark:hover:bg-sky-600 transition inline-flex items-center justify-center"
                          >
                            <i className="mgc_eye_2_line text-base" />
                          </button>
                          {can_update && (
                            <button
                              type="button"
                              onClick={() =>
                                navigate(
                                  isSuperAdminMode
                                    ? `/admin/roles/edit/${role.id}`
                                    : `/management/roles/edit/${role.id}`
                                )
                              }
                              title="Edit"
                              className="p-1.5 rounded-lg text-teal-600 hover:bg-teal-600 hover:text-white dark:text-teal-400 dark:hover:bg-teal-600 transition inline-flex items-center justify-center"
                            >
                              <i className="mgc_edit_line text-base" />
                            </button>
                          )}
                          {can_delete && !isProtectedRole(role) && !kids && (
                            <button
                              type="button"
                              onClick={() => handleDelete(role.id, role.name)}
                              title="Delete"
                              className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-600 hover:text-white dark:text-rose-400 dark:hover:bg-rose-600 transition inline-flex items-center justify-center"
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

        {/* legend removed per request */}

        {/* Pagination */}
        <PaginationControls
          currentPage={currentPage}
          totalPages={totalPages}
          startIndex={startIndex}
          totalItems={flatRoles.length}
          onPageChange={setCurrentPage}
        />
      </div>
    </>
  );
};

export default RoleManagement;

