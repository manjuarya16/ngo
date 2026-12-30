import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Preloader } from "@/components";
import { useProjectMasterStore } from "@/store/projectMasterStore";
import {
  showConfirmDialog,
  handleSuccessResponse,
  handleErrorResponse,
} from "@/utils/swalAlert";
import useModuleAccess from "@/hooks/useModuleAccess";
import type { ProjectMaster } from "@/interface/projectMasterInterface";

const normalizeStatus = (status: unknown): "A" | "I" => {
  const v = String(status || "")
    .trim()
    .toLowerCase();
  return v === "a" || v === "active" || v === "true" ? "A" : "I";
};

const TYPE_CONFIG = [
  {
    key: "type",
    label: "Project Types",
    badge: "Type",
    border: "border-blue-500",
    badgeBg: "bg-blue-100 text-blue-700",
    hoverBg: "hover:bg-blue-50 dark:hover:bg-blue-900/20",
    iconColor: "text-blue-500",
  },
  {
    key: "category",
    label: "Project Categories",
    badge: "Category",
    border: "border-emerald-500",
    badgeBg: "bg-emerald-100 text-emerald-700",
    hoverBg: "hover:bg-emerald-50 dark:hover:bg-emerald-900/20",
    iconColor: "text-emerald-500",
  },
  {
    key: "budget_category",
    label: "Budget Categories",
    badge: "Budget",
    border: "border-violet-500",
    badgeBg: "bg-violet-100 text-violet-700",
    hoverBg: "hover:bg-violet-50 dark:hover:bg-violet-900/20",
    iconColor: "text-violet-500",
  },
] as const;

const ManageProjectsMaster = () => {
  const navigate = useNavigate();
  const { masters, loading, getAllMasters, deleteMaster } =
    useProjectMasterStore();

  const [openType, setOpenType] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const { can_add, can_update, can_delete } = useModuleAccess(
    "projects-master-item",
  );

  useEffect(() => {
    getAllMasters();
  }, []);

  const handleDelete = async (id: number) => {
    const result = await showConfirmDialog(
      "Are you sure?",
      "You won't be able to revert this!",
    );
    if (!result.isConfirmed) return;
    try {
      await deleteMaster(id);
      handleSuccessResponse("Project Master", "deleted", null);
    } catch (error) {
      handleErrorResponse("Project Master", "delete", error);
    }
  };

  const getFiltered = (typeKey: string): ProjectMaster[] =>
    (masters || []).filter((m) => {
      if (m.master_type !== typeKey) return false;
      if (!searchQuery) return true;
      return (
        String(m.name || "")
          .toLowerCase()
          .includes(searchQuery.toLowerCase()) ||
        String(m.description || "")
          .toLowerCase()
          .includes(searchQuery.toLowerCase())
      );
    });

  return (
    <div className="card">
      {/* Toolbar */}
      <div className="flex flex-wrap justify-between items-center gap-3 p-5 border-b border-gray-200 dark:border-gray-700">
        <div className="relative w-64">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name..."
            className="form-input w-full pe-10 text-sm"
          />
          <span className="absolute inset-y-0 end-3 flex items-center text-slate-400">
            <i className="mgc_search_line text-lg" />
          </span>
        </div>
        {can_add && (
          <button
            onClick={() => navigate("/apps/projects-master/create")}
            className="btn bg-blue-600 text-white"
          >
            <i className="mgc_add_circle_line" /> Add New Master
          </button>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center items-center p-10">
          <Preloader />
        </div>
      ) : (
        <div className="p-5 space-y-4">
          {TYPE_CONFIG.map((config) => {
            const items = getFiltered(config.key);
            const isOpen = openType === config.key;

            return (
              <div
                key={config.key}
                className={`rounded-xl border-l-4 ${config.border} border border-gray-200 dark:border-gray-700 overflow-hidden`}
              >
                {/* Accordion Header */}
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setOpenType(isOpen ? null : config.key)}
                  onKeyDown={(e) =>
                    (e.key === "Enter" || e.key === " ") &&
                    setOpenType(isOpen ? null : config.key)
                  }
                  className={`flex cursor-pointer items-center gap-3 px-5 py-4 transition ${config.hoverBg}`}
                >
                  <i
                    className={`mgc_down_line text-lg text-slate-400 transition-transform ${isOpen ? "" : "-rotate-90"}`}
                  />
                  <span
                    className={`inline-flex items-center rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${config.badgeBg}`}
                  >
                    {config.badge}
                  </span>
                  <span className="font-semibold text-gray-900 dark:text-gray-100">
                    {config.label}
                  </span>
                  <span className="ms-auto rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {items.length} item{items.length !== 1 ? "s" : ""}
                  </span>
                  {can_add && (
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        navigate(
                          `/apps/projects-master/create?type=${config.key}`,
                        );
                      }}
                      className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-sm hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                      title={`Add ${config.label}`}
                    >
                      <i className="mgc_add_circle_line text-base" />
                      Add
                    </button>
                  )}
                </div>

                {/* Accordion Body */}
                {isOpen && (
                  <div className="border-t border-gray-200 dark:border-gray-700">
                    {items.length === 0 ? (
                      <div className="px-8 py-6 text-sm text-gray-500 dark:text-gray-400">
                        No records found.{" "}
                        {can_add && (
                          <button
                            onClick={() =>
                              navigate("/apps/projects-master/create")
                            }
                            className="text-primary underline"
                          >
                            Add one now.
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full divide-y divide-gray-200 dark:divide-gray-700 text-sm">
                          <thead className="bg-slate-50 dark:bg-slate-800">
                            <tr>
                              {[
                                "#",
                                "Name",
                                "Description",
                                "Status",
                                "Actions",
                              ].map((h) => (
                                <th
                                  key={h}
                                  className={`px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider ${
                                    h === "Status" || h === "Actions"
                                      ? "text-center"
                                      : ""
                                  }`}
                                >
                                  {h}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100 dark:divide-gray-700 bg-white dark:bg-slate-900">
                            {items.map((master, idx) => (
                              <tr
                                key={master.id}
                                className="hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                              >
                                <td className="px-4 py-3 text-gray-500 w-10">
                                  {idx + 1}
                                </td>
                                <td className="px-4 py-3 font-medium text-gray-800 dark:text-gray-200">
                                  {master.name}
                                </td>
                                <td className="px-4 py-3 text-gray-500 dark:text-gray-400">
                                  {master.description || "—"}
                                </td>
                                <td className="px-4 py-3 text-center">
                                  <span
                                    className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                                      normalizeStatus(master.is_active) === "A"
                                        ? "bg-emerald-100 text-emerald-700"
                                        : "bg-amber-100 text-amber-700"
                                    }`}
                                  >
                                    {normalizeStatus(master.is_active) === "A"
                                      ? "Active"
                                      : "Inactive"}
                                  </span>
                                </td>
                                <td className="px-4 py-3 text-center">
                                  <div className="flex items-center justify-center gap-1">
                                    <button
                                      onClick={() =>
                                        navigate(
                                          `/apps/projects-master/detail/${master.id}`,
                                        )
                                      }
                                      className="p-1.5 rounded-lg text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors"
                                      title="View"
                                    >
                                      <i className="mgc_eye_2_line text-base" />
                                    </button>
                                    {can_update && config.key !== "category" && (
                                      <button
                                        onClick={() =>
                                          navigate(
                                            `/apps/projects-master/edit/${master.id}`,
                                          )
                                        }
                                        className="p-1.5 rounded-lg text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/30 transition-colors"
                                        title="Edit"
                                      >
                                        <i className="mgc_edit_line text-base" />
                                      </button>
                                    )}
                                    {can_delete && config.key !== "category" && (
                                      <button
                                        onClick={() => handleDelete(master.id)}
                                        className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors"
                                        title="Delete"
                                      >
                                        <i className="mgc_delete_line text-base" />
                                      </button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ManageProjectsMaster;
