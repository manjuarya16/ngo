import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { PageBreadcrumb, Preloader } from "@/components";
import { useVolunteerMasterStore } from "@/store/volunteerMasterStore";
import {
  showConfirmDialog,
  handleSuccessResponse,
  handleErrorResponse,
} from "@/utils/swalAlert";
import StatusBadge from "./components/StatusBadge";
import VolunteerMasterStatistics from "./components/VolunteerMasterStatistics";
import type { VolunteerMaster } from "@/interface/volunteerMasterInterface";
import useModuleAccess from "@/hooks/useModuleAccess";

export const TYPE_CONFIG = [
  // ── Personal & Identity ──
  { key: "volunteer_type", label: "Volunteer Types", badge: "Type", border: "border-blue-500", badgeBg: "bg-blue-100 text-blue-700", hoverBg: "hover:bg-blue-50 dark:hover:bg-blue-900/20" },
  { key: "referral_source", label: "Referral Sources", badge: "Referral", border: "border-blue-500", badgeBg: "bg-blue-100 text-blue-700", hoverBg: "hover:bg-blue-50 dark:hover:bg-blue-900/20" },
  { key: "gender", label: "Genders", badge: "Gender", border: "border-blue-500", badgeBg: "bg-blue-100 text-blue-700", hoverBg: "hover:bg-blue-50 dark:hover:bg-blue-900/20" },
  { key: "blood_group", label: "Blood Groups", badge: "Blood", border: "border-blue-500", badgeBg: "bg-blue-100 text-blue-700", hoverBg: "hover:bg-blue-50 dark:hover:bg-blue-900/20" },
  { key: "nationality", label: "Nationalities", badge: "Nationality", border: "border-blue-500", badgeBg: "bg-blue-100 text-blue-700", hoverBg: "hover:bg-blue-50 dark:hover:bg-blue-900/20" },
  { key: "religion", label: "Religions", badge: "Religion", border: "border-blue-500", badgeBg: "bg-blue-100 text-blue-700", hoverBg: "hover:bg-blue-50 dark:hover:bg-blue-900/20" },

  // ── Professional Background ──
  { key: "occupation", label: "Occupations", badge: "Occupation", border: "border-emerald-500", badgeBg: "bg-emerald-100 text-emerald-700", hoverBg: "hover:bg-emerald-50 dark:hover:bg-emerald-900/20" },
  { key: "qualification", label: "Qualifications", badge: "Qualification", border: "border-emerald-500", badgeBg: "bg-emerald-100 text-emerald-700", hoverBg: "hover:bg-emerald-50 dark:hover:bg-emerald-900/20" },
  { key: "has_own_vehicle", label: "Vehicle Options", badge: "Vehicle", border: "border-emerald-500", badgeBg: "bg-emerald-100 text-emerald-700", hoverBg: "hover:bg-emerald-50 dark:hover:bg-emerald-900/20" },
  
  // ── Compliance & Legal ──
  { key: "agreement_signed", label: "Agreement Options", badge: "Agreement", border: "border-violet-500", badgeBg: "bg-violet-100 text-violet-700", hoverBg: "hover:bg-violet-50 dark:hover:bg-violet-900/20" },
  { key: "police_verification", label: "Police Verification", badge: "Police", border: "border-violet-500", badgeBg: "bg-violet-100 text-violet-700", hoverBg: "hover:bg-violet-50 dark:hover:bg-violet-900/20" },
  { key: "photo_media_consent", label: "Media Consent", badge: "Media", border: "border-violet-500", badgeBg: "bg-violet-100 text-violet-700", hoverBg: "hover:bg-violet-50 dark:hover:bg-violet-900/20" },
  { key: "pocso_training", label: "POCSO Training", badge: "POCSO", border: "border-violet-500", badgeBg: "bg-violet-100 text-violet-700", hoverBg: "hover:bg-violet-50 dark:hover:bg-violet-900/20" },
  { key: "nda_confidentiality_signed", label: "NDA Options", badge: "NDA", border: "border-violet-500", badgeBg: "bg-violet-100 text-violet-700", hoverBg: "hover:bg-violet-50 dark:hover:bg-violet-900/20" },

  // ── Skills & Abilities ──
  { key: "primary_skill_area", label: "Skill Areas", badge: "Skill", border: "border-amber-500", badgeBg: "bg-amber-100 text-amber-700", hoverBg: "hover:bg-amber-50 dark:hover:bg-amber-900/20" },
  { key: "proficiency_level", label: "Proficiency Levels", badge: "Proficiency", border: "border-amber-500", badgeBg: "bg-amber-100 text-amber-700", hoverBg: "hover:bg-amber-50 dark:hover:bg-amber-900/20" },
  { key: "first_aid_certified", label: "First Aid Options", badge: "First Aid", border: "border-amber-500", badgeBg: "bg-amber-100 text-amber-700", hoverBg: "hover:bg-amber-50 dark:hover:bg-amber-900/20" },
  { key: "driving_licence", label: "Driving Licences", badge: "Driving", border: "border-amber-500", badgeBg: "bg-amber-100 text-amber-700", hoverBg: "hover:bg-amber-50 dark:hover:bg-amber-900/20" },

  // ── Availability & Preferences ──
  { key: "available_days", label: "Available Days", badge: "Days", border: "border-rose-500", badgeBg: "bg-rose-100 text-rose-700", hoverBg: "hover:bg-rose-50 dark:hover:bg-rose-900/20" },
  { key: "preferred_shift", label: "Preferred Shifts", badge: "Shift", border: "border-rose-500", badgeBg: "bg-rose-100 text-rose-700", hoverBg: "hover:bg-rose-50 dark:hover:bg-rose-900/20" },
  { key: "willing_to_travel_outstation", label: "Outstation Travel", badge: "Travel", border: "border-rose-500", badgeBg: "bg-rose-100 text-rose-700", hoverBg: "hover:bg-rose-50 dark:hover:bg-rose-900/20" },
  { key: "available_for_emergencies", label: "Emergency Availability", badge: "Emergency", border: "border-rose-500", badgeBg: "bg-rose-100 text-rose-700", hoverBg: "hover:bg-rose-50 dark:hover:bg-rose-900/20" },
  { key: "can_work_remotely", label: "Remote Work", badge: "Remote", border: "border-rose-500", badgeBg: "bg-rose-100 text-rose-700", hoverBg: "hover:bg-rose-50 dark:hover:bg-rose-900/20" },
  { key: "preferred_work_type", label: "Work Types", badge: "Work Type", border: "border-rose-500", badgeBg: "bg-rose-100 text-rose-700", hoverBg: "hover:bg-rose-50 dark:hover:bg-rose-900/20" },

  // ── Enrolment & Status ──
  { key: "status", label: "Statuses", badge: "Status", border: "border-cyan-500", badgeBg: "bg-cyan-100 text-cyan-700", hoverBg: "hover:bg-cyan-50 dark:hover:bg-cyan-900/20" },
  { key: "exit_reason", label: "Exit Reasons", badge: "Exit", border: "border-cyan-500", badgeBg: "bg-cyan-100 text-cyan-700", hoverBg: "hover:bg-cyan-50 dark:hover:bg-cyan-900/20" },
] as const;

export const getDynamicConfigs = (masters: VolunteerMaster[]) => {
  const configs: any[] = [...TYPE_CONFIG];
  const knownKeys = new Set(configs.map((c) => c.key));
  
  masters.forEach((m) => {
    if (m.master_type && !knownKeys.has(m.master_type)) {
      knownKeys.add(m.master_type);
      configs.push({
        key: m.master_type,
        label: m.master_type.split("_").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" "),
        badge: "Custom",
        border: "border-gray-500",
        badgeBg: "bg-gray-100 text-gray-700",
        hoverBg: "hover:bg-gray-50 dark:hover:bg-gray-900/20"
      });
    }
  });
  return configs;
};

const VolunteerMasterApp = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const {
    volunteerMasters,
    fetchAllVolunteerMaster: getAllVolunteerMasters,
    deleteVolunteerMaster,
    updateVolunteerMaster,
  } = useVolunteerMasterStore();

  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [collapsedTypes, setCollapsedTypes] = useState<Set<string>>(new Set());

  const { can_add, can_update, can_delete } = useModuleAccess("volunteer-master-item");

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await getAllVolunteerMasters();
      setLoading(false);
    };
    loadData();
  }, [getAllVolunteerMasters]);

  useEffect(() => {
    const typeFromUrl = searchParams.get("type");
    if (typeFromUrl) {
      setCollapsedTypes((prev) => {
        const next = new Set(prev);
        next.delete(typeFromUrl);
        return next;
      });
    }
  }, [searchParams]);

  const allConfigs = getDynamicConfigs(volunteerMasters || []);

  const toggleType = (key: string) => {
    setCollapsedTypes((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  const expandAll = () => {
    setCollapsedTypes(new Set());
  };

  const collapseAll = () => {
    setCollapsedTypes(new Set(allConfigs.map((c) => c.key)));
  };

  const handleDeleteMaster = async (master: any) => {
    const res = await showConfirmDialog(
      "Are you sure?",
      "You won't be able to revert this!"
    );
    if (!res.isConfirmed) return;
    try {
      await deleteVolunteerMaster(master.id);
      handleSuccessResponse("Master option", "deleted", null);
    } catch (error) {
      handleErrorResponse("Master option", "delete", error);
    }
  };

  const getFiltered = (typeKey: string): VolunteerMaster[] =>
    (volunteerMasters || []).filter((m) => {
      if (m.master_type !== typeKey) return false;
      if (!search) return true;
      return String(m.name || "").toLowerCase().includes(search.toLowerCase()) || 
             String(m.master_type || "").toLowerCase().includes(search.toLowerCase());
    });

  return (
    <>
      <PageBreadcrumb
        title="Volunteer Master"
        name="Volunteer Master"
        breadCrumbItems={["Apps", "Volunteer Master"]}
      />
      <div className="mt-6">
        <VolunteerMasterStatistics masters={volunteerMasters || []} allConfigs={allConfigs} />

        <div className="card">
          <div className="flex flex-wrap justify-between items-center gap-3 p-5 border-b border-gray-200 dark:border-gray-700">
            <div className="relative w-64">
              <input
                type="text"
                placeholder="Search sub-categories..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="form-input w-full pe-10 text-sm"
              />
              <span className="absolute inset-y-0 end-3 flex items-center text-slate-400">
                <i className="mgc_search_line text-lg" />
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={expandAll}
                className="btn bg-dark/10 text-xs font-medium text-slate-700 hover:bg-dark hover:text-white dark:text-slate-200"
              >
                <i className="mgc_down_line me-1" />
                Expand all
              </button>
              <button
                type="button"
                onClick={collapseAll}
                className="btn bg-dark/10 text-xs font-medium text-slate-700 hover:bg-dark hover:text-white dark:text-slate-200"
              >
                <i className="mgc_up_line me-1" />
                Collapse all
              </button>
              {can_add && (
                <button
                  type="button"
                  onClick={() => navigate("/apps/volunteer-master/add")}
                  className="btn bg-primary text-xs font-medium text-white hover:bg-primary-600"
                >
                  <i className="mgc_add_circle_line me-1 text-sm" />
                  Add Option
                </button>
              )}
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center items-center p-10">
              <Preloader />
            </div>
          ) : (
            <div className="p-5 space-y-4">
              {allConfigs.map((config) => {
                  const items = getFiltered(config.key);
                  // Auto-hide empty categories if searching, but show if matched
                  if (search && items.length === 0) return null;

                  const isOpen = search.trim() !== "" || !collapsedTypes.has(config.key);

                  return (
                  <div
                    key={config.key}
                    className={`rounded-xl border-l-4 ${config.border} border border-gray-200 dark:border-gray-700 overflow-hidden`}
                  >
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => toggleType(config.key)}
                      onKeyDown={(e) =>
                        (e.key === "Enter" || e.key === " ") &&
                        toggleType(config.key)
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
                      <div className="ms-auto flex items-center gap-2">
                        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          {items.length} item{items.length !== 1 ? "s" : ""}
                        </span>
                        {can_add && (
                          <button
                            type="button"
                            title={`Add ${config.badge}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(`/apps/volunteer-master/add?type=${config.key}`);
                            }}
                            className="inline-flex items-center px-1"
                          >
                            <i className="mgc_add_circle_line text-lg text-primary hover:text-primary/80" />
                          </button>
                        )}
                      </div>
                    </div>

                    {isOpen && (
                      <div className="border-t border-gray-200 dark:border-gray-700">
                        {items.length === 0 ? (
                          <div className="px-8 py-6 text-sm text-gray-500 dark:text-gray-400">
                            No records found.{" "}
                            {can_add && (
                              <button
                                onClick={() => navigate(`/apps/volunteer-master/add?type=${config.key}`)}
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
                                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">#</th>
                                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Name</th>
                                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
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
                                    <td className="px-4 py-3 text-center">
                                      <label className="relative inline-flex cursor-pointer items-center justify-center">
                                        <input
                                          type="checkbox"
                                          checked={master.is_active}
                                          onChange={async () => {
                                            if (!can_update) return;
                                            try {
                                              await updateVolunteerMaster({
                                                id: master.id,
                                                master_type: master.master_type,
                                                name: master.name,
                                                is_active: !master.is_active,
                                              });
                                              handleSuccessResponse("Status", "updated", null);
                                            } catch (error) {
                                              console.error("Toggle failed:", error);
                                            }
                                          }}
                                          disabled={!can_update}
                                          className="peer sr-only"
                                        />
                                        <div className="peer h-5 w-9 rounded-full bg-gray-200 after:absolute after:left-[2px] after:top-[2px] after:h-4 after:w-4 after:rounded-full after:border after:border-gray-300 after:bg-white after:transition-all after:content-[''] peer-checked:bg-primary peer-checked:after:translate-x-full peer-checked:after:border-white peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-primary/30 disabled:opacity-50 dark:border-gray-600 dark:bg-gray-700 dark:peer-focus:ring-primary/80"></div>
                                      </label>
                                    </td>
                                    <td className="px-4 py-3 text-center">
                                      <div className="flex items-center justify-center gap-1">
                                        {can_update && (
                                          <button
                                            onClick={() => navigate(`/apps/volunteer-master/edit/${master.id}`)}
                                            className="p-1.5 rounded-lg text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/30 transition-colors"
                                            title="Edit"
                                          >
                                            <i className="mgc_edit_line text-base" />
                                          </button>
                                        )}
                                        {can_delete && (
                                          <button
                                            onClick={() => handleDeleteMaster(master)}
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
      </div>
    </>
  );
};

export default VolunteerMasterApp;
