import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import { PageBreadcrumb } from "@/components";
import { getMenuItems } from "@/helpers/menu";
import { ModuleAccess } from "@/interface/accessManagementInterface";
import useAccessManagementStore from "@/store/accessManagementStore";
import { useAuthStore } from "@/store";
import useRoleStore from "@/store/roleStore";

const flattenMenuItems = (
  items: any[],
): { module_key: string; module_name: string }[] => {
  const result: { module_key: string; module_name: string }[] = [];
  for (const item of items) {
    if (item.isTitle || item.key === "auth") continue;
    if (item.children?.length) {
      // include children as individual modules
      for (const child of item.children) {
        if (child.url)
          result.push({ module_key: child.key, module_name: child.label });
      }
    } else if (item.url) {
      result.push({ module_key: item.key, module_name: item.label });
    }
  }
  // dedupe by key
  const seen = new Set<string>();
  return result.filter((m) => {
    if (seen.has(m.module_key)) return false;
    seen.add(m.module_key);
    return true;
  });
};

// Removed static moduleItems - will calculate dynamically

const createDefaultAccess = (roleId: number, modules: any[], allTrue = false): ModuleAccess[] =>
  modules.map((item) => ({
    role_id: roleId,
    module_key: item.module_key,
    module_name: item.module_name,
    can_view: allTrue,
    can_add: allTrue,
    can_update: allTrue,
    can_delete: allTrue,
  }));

const mergeAccess = (
  roleId: number,
  savedAccess: ModuleAccess[],
  modules: any[],
  isSelectedRoleAdmin = false,
) => {
  const savedByModule = new Map(
    savedAccess.map((item) => [item.module_key, item]),
  );
  return createDefaultAccess(roleId, modules, isSelectedRoleAdmin).map((item) => {
    const saved = savedByModule.get(item.module_key);
    if (saved) return { ...item, ...saved, role_id: roleId };
    return item;
  });
};

// ── Color token map ──────────────────────────────────────────────────────────
type ActionColor = "sky" | "emerald" | "amber" | "rose";

const colorTokens: Record<
  ActionColor,
  { pill: string; dot: string; header: string; legend: string }
> = {
  sky: {
    pill: "bg-sky-50 text-sky-700 ring-1 ring-sky-300 dark:bg-sky-900/30 dark:text-sky-300 dark:ring-sky-700",
    dot: "bg-sky-500",
    header: "text-sky-600 dark:text-sky-400",
    legend: "bg-sky-500",
  },
  emerald: {
    pill: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-300 dark:bg-emerald-900/30 dark:text-emerald-300 dark:ring-emerald-700",
    dot: "bg-emerald-500",
    header: "text-emerald-600 dark:text-emerald-400",
    legend: "bg-emerald-500",
  },
  amber: {
    pill: "bg-amber-50 text-amber-700 ring-1 ring-amber-300 dark:bg-amber-900/30 dark:text-amber-300 dark:ring-amber-700",
    dot: "bg-amber-500",
    header: "text-amber-600 dark:text-amber-400",
    legend: "bg-amber-500",
  },
  rose: {
    pill: "bg-rose-50 text-rose-700 ring-1 ring-rose-300 dark:bg-rose-900/30 dark:text-rose-300 dark:ring-rose-700",
    dot: "bg-rose-500",
    header: "text-rose-600 dark:text-rose-400",
    legend: "bg-rose-500",
  },
};

const ACTIONS_WITH_COLOR = [
  { key: "can_view" as const, label: "View", color: "sky" as ActionColor },
  { key: "can_add" as const, label: "Add", color: "emerald" as ActionColor },
  {
    key: "can_update" as const,
    label: "Update",
    color: "amber" as ActionColor,
  },
  { key: "can_delete" as const, label: "Delete", color: "rose" as ActionColor },
];

// ── Module avatar palette ────────────────────────────────────────────────────
const avatarPalette = [
  "bg-indigo-500",
  "bg-violet-500",
  "bg-sky-500",
  "bg-emerald-500",
  "bg-amber-500",
  "bg-rose-500",
];

const AccessManagement: React.FC<{ isSuperAdminMode?: boolean }> = ({ isSuperAdminMode = false }) => {
  const { user } = useAuthStore();
  const { roles, fetchRoles } = useRoleStore();
  const { access, loading, saving, fetchRoleAccess, saveRoleAccess } =
    useAccessManagementStore();
  const [selectedRoleId, setSelectedRoleId] = useState<number | null>(null);
  const [draftAccess, setDraftAccess] = useState<ModuleAccess[]>([]);

  useEffect(() => {
    fetchRoles(true, isSuperAdminMode).then(() => {
      const loadedRoles = useRoleStore.getState().roles;
      const filtered = loadedRoles.filter((role) => {
        if (isSuperAdminMode) return true;
        // Include all roles belonging to this tenant/context
        return true;
      });
      if (filtered.length > 0) {
        setSelectedRoleId((prev) => {
          const isValid = prev && filtered.some((r) => Number(r.id) === Number(prev));
          const targetId = isValid ? prev : Number(filtered[0].id);
          fetchRoleAccess(targetId, true);
          return targetId;
        });
      } else {
        setSelectedRoleId(null);
        setDraftAccess([]);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSuperAdminMode]);

  const selectableRoles = useMemo(() => {
    return roles.filter((role) => {
      if (isSuperAdminMode) return true;
      return true;
    });
  }, [roles, isSuperAdminMode]);

  const isAdmin = useMemo(() => {
    if (isSuperAdminMode) return true; // Super Admins always have access to this page
    if (!user?.role_id) return false;
    if (Number(user.role_id) === 1) return true;
    const userRole = roles.find((r) => Number(r.id) === Number(user.role_id));
    return userRole?.name?.toLowerCase().includes("admin") ?? false;
  }, [roles, user?.role_id, isSuperAdminMode]);

  const isSelectedRoleAdmin = useMemo(() => {
    if (!selectedRoleId) return false;
    if (Number(selectedRoleId) === 1) return true;
    const role = roles.find((r) => Number(r.id) === Number(selectedRoleId));
    return role?.name?.toLowerCase().includes("admin") ?? false;
  }, [roles, selectedRoleId]);

  const activeModuleItems = useMemo(() => {
    // Generate menu items based on environment, then flatten
    return flattenMenuItems(getMenuItems());
  }, []);

  useEffect(() => {
    if (selectedRoleId) {
      setDraftAccess(mergeAccess(selectedRoleId, access, activeModuleItems, isSelectedRoleAdmin));
    }
  }, [access, selectedRoleId, isSelectedRoleAdmin, activeModuleItems]);

  const toggleAccess = (
    moduleKey: string,
    action: "can_view" | "can_add" | "can_update" | "can_delete",
  ) => {
    setDraftAccess((items) =>
      items.map((item) =>
        item.module_key === moduleKey
          ? { ...item, [action]: !item[action] }
          : item,
      ),
    );
  };

  const toggleModule = (moduleKey: string, checked: boolean) => {
    setDraftAccess((items) =>
      items.map((item) =>
        item.module_key === moduleKey
          ? {
              ...item,
              can_view: checked,
              can_add: checked,
              can_update: checked,
              can_delete: checked,
            }
          : item,
      ),
    );
  };

  const handleSave = async () => {
    if (!selectedRoleId) return;
    await saveRoleAccess(selectedRoleId, draftAccess);
  };

  const selectedRole = roles.find(
    (role) => Number(role.id) === Number(selectedRoleId),
  );

  // ── Stats ──────────────────────────────────────────────────────────────────
  const stats = useMemo(() => {
    const total = draftAccess.length > 0 ? draftAccess.length : activeModuleItems.length;
    const anyAccess = draftAccess.filter((m) =>
      ACTIONS_WITH_COLOR.some((a) => m[a.key]),
    ).length;
    const fullAccess = draftAccess.filter((m) =>
      ACTIONS_WITH_COLOR.every((a) => m[a.key]),
    ).length;
    return { total, anyAccess, fullAccess };
  }, [draftAccess, activeModuleItems]);

  // ── Admin guard ────────────────────────────────────────────────────────────
  if (roles.length > 0 && !isAdmin && user?.role_id) {
    return (
      <>
        <PageBreadcrumb
          name="User Access Manage"
          title="User Access Manage"
          breadCrumbItems={["Konrix", "Access"]}
        />
        <div className="card">
          <div className="p-6 text-center">
            <i className="mgc_shield_check_line text-5xl text-danger"></i>
            <h4 className="mt-4 text-lg font-semibold text-gray-800 dark:text-gray-200">
              Admin access required
            </h4>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <PageBreadcrumb
        name="User Access Manage"
        title="User Access Manage"
        breadCrumbItems={["Konrix", "Access"]}
      />

      {/* ── Gradient header banner ─────────────────────────────────────────── */}
      <div className="rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 p-6 mb-6 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-white">Access Management</h2>
            <p className="text-indigo-200 text-sm mt-0.5">
              Configure module-level permissions per role
            </p>
          </div>
          <div className="flex items-center gap-4">
            {[
              { label: "Total Modules", value: stats.total },
              { label: "With Access", value: stats.anyAccess },
              { label: "Full Access", value: stats.fullAccess },
            ].map((s) => (
              <div
                key={s.label}
                className="text-center bg-white/10 rounded-xl px-4 py-2 min-w-[80px]"
              >
                <p className="text-2xl font-bold text-white">{s.value}</p>
                <p className="text-xs text-indigo-200 mt-0.5 whitespace-nowrap">
                  {s.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card overflow-hidden">
        {/* ── Sticky control bar ──────────────────────────────────────────── */}
        <div className="sticky top-0 z-10 bg-white dark:bg-slate-800 border-b border-gray-200 dark:border-gray-700 px-6 py-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            {/* Role selector */}
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-indigo-100 dark:bg-indigo-900/40 text-indigo-600 dark:text-indigo-400 shrink-0">
                <i className="mgc_user_setting_line text-base"></i>
              </span>
              <select
                id="role-select"
                className="form-select min-w-[220px] border-gray-300 dark:border-slate-600 rounded-lg text-sm focus:ring-indigo-500 focus:border-indigo-500 disabled:opacity-60 disabled:bg-gray-100 dark:disabled:bg-slate-700"
                value={selectedRoleId ?? ""}
                disabled={selectableRoles.length === 0}
                onChange={(e) => {
                  const id = Number(e.target.value);
                  if (!id) return;
                  setSelectedRoleId(id);
                  fetchRoleAccess(id, true);
                }}
              >
                {selectableRoles.length === 0 ? (
                  <option value="" disabled>
                    No custom roles available
                  </option>
                ) : (
                  selectableRoles.map((role) => (
                    <option key={role.id} value={role.id}>
                      {role.name}
                    </option>
                  ))
                )}
              </select>
            </div>

            {/* Color legend */}
            <div className="hidden md:flex items-center gap-3">
              {ACTIONS_WITH_COLOR.map((a) => (
                <div key={a.key} className="flex items-center gap-1.5">
                  <span
                    className={`w-2.5 h-2.5 rounded-full ${colorTokens[a.color].legend}`}
                  ></span>
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {a.label}
                  </span>
                </div>
              ))}
            </div>

            {/* Save button */}
            <button
              type="button"
              className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
              disabled={!selectedRoleId || saving}
              onClick={handleSave}
            >
              {saving ? (
                <>
                  <svg
                    className="animate-spin w-4 h-4"
                    viewBox="0 0 24 24"
                    fill="none"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8v8H4z"
                    />
                  </svg>
                  Saving…
                </>
              ) : (
                <>
                  <i className="mgc_save_2_line text-base"></i>
                  Save Access
                </>
              )}
            </button>
          </div>
        </div>

        {/* ── Table ───────────────────────────────────────────────────────── */}
        <div className="relative overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-gray-200 dark:border-gray-700">
              <tr>
                <th className="py-3.5 ps-6 pe-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 min-w-[240px]">
                  Module
                </th>
                {ACTIONS_WITH_COLOR.map((action) => (
                  <th
                    key={action.key}
                    className="px-4 py-3.5 text-center text-xs font-semibold uppercase tracking-wider"
                  >
                    <div className="inline-flex items-center gap-1.5">
                      <span
                        className={`w-2 h-2 rounded-full ${colorTokens[action.color].legend}`}
                      ></span>
                      <span className={colorTokens[action.color].header}>
                        {action.label}
                      </span>
                    </div>
                  </th>
                ))}
                <th className="px-6 py-3.5 text-center text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  All
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700/60">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center">
                    <div className="flex flex-col items-center gap-3 text-gray-400">
                      <svg
                        className="animate-spin w-8 h-8 text-indigo-500"
                        viewBox="0 0 24 24"
                        fill="none"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        />
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8v8H4z"
                        />
                      </svg>
                      <span className="text-sm">Loading access settings…</span>
                    </div>
                  </td>
                </tr>
              ) : selectableRoles.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center">
                    <div className="flex flex-col items-center justify-center max-w-md mx-auto px-4">
                      <div className="w-16 h-16 rounded-2xl bg-indigo-50 dark:bg-indigo-900/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400 mb-4 shadow-sm">
                        <i className="mgc_user_setting_line text-3xl"></i>
                      </div>
                      <h3 className="text-base font-semibold text-gray-800 dark:text-gray-200 mb-1">
                        No Custom Roles Available
                      </h3>
                      <p className="text-sm text-gray-500 dark:text-gray-400 text-center mb-6">
                        The root <strong>Admin</strong> role already has full access to all system modules by default. To configure role-based permissions, please create roles in Role Management first.
                      </p>
                      <Link
                        to={isSuperAdminMode ? "/super-admin/roles" : "/management/roles"}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium transition-colors shadow-sm"
                      >
                        <i className="mgc_add_circle_line text-base"></i>
                        Go to Role Management
                      </Link>
                    </div>
                  </td>
                </tr>
              ) : draftAccess.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center text-gray-400">
                    <i className="mgc_inbox_line text-4xl block mb-2 opacity-50"></i>
                    <span className="text-sm">No modules found</span>
                  </td>
                </tr>
              ) : (
                draftAccess.map((item, rowIdx) => {
                  const allChecked = ACTIONS_WITH_COLOR.every(
                    (a) => item[a.key],
                  );
                  const avatarBg = avatarPalette[rowIdx % avatarPalette.length];
                  const initial = (item.module_name || item.module_key)
                    .charAt(0)
                    .toUpperCase();

                  return (
                    <tr
                      key={item.module_key}
                      className="hover:bg-indigo-50/40 dark:hover:bg-indigo-900/10 transition-colors"
                    >
                      {/* Module cell */}
                      <td className="py-3.5 ps-6 pe-3">
                        <div className="flex items-center gap-3">
                          <span
                            className={`inline-flex h-9 w-9 items-center justify-center rounded-lg text-white text-sm font-bold shrink-0 ${avatarBg}`}
                          >
                            {initial}
                          </span>
                          <div>
                            <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                              {item.module_name}
                            </div>
                            <div className="text-xs text-gray-400 font-mono">
                              {item.module_key}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Action checkbox cells */}
                      {ACTIONS_WITH_COLOR.map((action) => {
                        const active = !!item[action.key];
                        return (
                          <td
                            key={action.key}
                            className="px-4 py-3.5 text-center"
                          >
                            <input
                              type="checkbox"
                              checked={active}
                              onChange={() =>
                                toggleAccess(item.module_key, action.key)
                              }
                              aria-label={`${selectedRole?.name || "Role"} ${item.module_name} ${action.label}`}
                              className="w-5 h-5 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500 cursor-pointer dark:border-gray-600 dark:bg-gray-700"
                            />
                          </td>
                        );
                      })}

                      {/* All toggle (Checkbox) */}
                      <td className="px-6 py-3.5 text-center">
                        <input
                          type="checkbox"
                          checked={allChecked}
                          onChange={(e) =>
                            toggleModule(item.module_key, e.target.checked)
                          }
                          aria-label={`${selectedRole?.name || "Role"} ${item.module_name} all access`}
                          className="w-5 h-5 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500 cursor-pointer dark:border-gray-600 dark:bg-gray-700"
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* ── Footer hint ─────────────────────────────────────────────────── */}
        {draftAccess.length > 0 && !loading && (
          <div className="px-6 py-3 border-t border-gray-100 dark:border-gray-700 flex flex-wrap items-center gap-4 text-xs text-gray-400 dark:text-gray-500">
            <span>
              <strong className="text-gray-500 dark:text-gray-400">
                Permissions
              </strong>{" "}
              — check or uncheck individual permissions (View, Add, Update,
              Delete).
            </span>
            <span>
              <strong className="text-gray-500 dark:text-gray-400">
                All checkbox
              </strong>{" "}
              — check to grant or uncheck to revoke all four permissions at
              once.
            </span>
          </div>
        )}
      </div>
    </>
  );
};

export default AccessManagement;
