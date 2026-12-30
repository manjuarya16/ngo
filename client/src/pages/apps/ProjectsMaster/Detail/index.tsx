import { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { PageBreadcrumb, Preloader } from "../../../../components";
import { useProjectMasterStore } from "@/store/projectMasterStore";
import { masterTypeConfig } from "../helpers";
import useModuleAccess from "@/hooks/useModuleAccess";

const ProjectsMasterDetail = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id?: string }>();
  const { selectedMaster, loading, getMasterById, resetSelectedMaster } =
    useProjectMasterStore();

  const { can_add, can_update, can_delete } = useModuleAccess(
    "projects-master-item",
  );

  useEffect(() => {
    if (id) {
      resetSelectedMaster();
      getMasterById(id);
    }
  }, [id, getMasterById, resetSelectedMaster]);

  if (loading || !selectedMaster) {
    return (
      <div className="flex justify-center items-center h-screen">
        <Preloader />
      </div>
    );
  }

  const config =
    masterTypeConfig[selectedMaster.master_type] ?? masterTypeConfig.type;
  const isActive = selectedMaster.is_active;

  return (
    <div>
      <PageBreadcrumb
        title="Project Master Detail"
        name="Project Master Detail"
        breadCrumbItems={["Apps", "Projects Master", "Detail"]}
      />

      {/* ── Hero Banner ── */}
      <div
        className={`mt-6 rounded-2xl bg-gradient-to-br ${config.gradient} p-6 text-white shadow-lg mb-6`}
      >
        <div className="flex flex-wrap justify-between items-center gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-white/20 flex items-center justify-center">
              <i className={`${config.icon} text-4xl text-white`} />
            </div>
            <div>
              <p className="text-xs text-white/70 uppercase tracking-widest mb-1">
                {config.label}
              </p>
              <h2 className="text-2xl font-bold">{selectedMaster.name}</h2>
              <div className="flex items-center gap-2 mt-1.5">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${isActive ? "bg-white/20 text-white" : "bg-black/20 text-white/70"}`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${isActive ? "bg-green-300" : "bg-red-300"}`}
                  />
                  {isActive ? "Active" : "Inactive"}
                </span>
                {selectedMaster.id && (
                  <span className="text-xs text-white/60 font-mono">
                    ID #{selectedMaster.id}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => navigate("/apps/projects-master")}
              className="btn bg-white/20 hover:bg-white/30 text-white text-sm font-medium border border-white/30"
            >
              <i className="mgc_arrow_left_line me-2" /> Back
            </button>
            <button
              type="button"
              onClick={() =>
                navigate(`/apps/projects-master/edit/${selectedMaster.id}`)
              }
              className="btn bg-white text-sm font-semibold hover:bg-white/90"
              style={{ color: "inherit" }}
            >
              <i className={`mgc_edit_line me-2 ${config.color}`} />
              <span className={config.color}>Edit</span>
            </button>
          </div>
        </div>
      </div>

      {/* ── Detail Cards ── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        {/* Type card */}
        <div className="card p-5 flex items-center gap-4">
          <div
            className={`w-12 h-12 rounded-xl ${config.bg} flex items-center justify-center shrink-0`}
          >
            <i className={`${config.icon} text-2xl ${config.color}`} />
          </div>
          <div>
            <p className="text-xs text-slate-500 uppercase tracking-wide">
              Master Type
            </p>
            <p className="font-semibold text-slate-800 dark:text-slate-100 mt-0.5">
              {config.label}
            </p>
          </div>
        </div>

        {/* Status card */}
        <div className="card p-5 flex items-center gap-4">
          <div
            className={`w-12 h-12 rounded-xl ${isActive ? "bg-success/10" : "bg-danger/10"} flex items-center justify-center shrink-0`}
          >
            <i
              className={`${isActive ? "mgc_check_circle_line text-success" : "mgc_close_circle_line text-danger"} text-2xl`}
            />
          </div>
          <div>
            <p className="text-xs text-slate-500 uppercase tracking-wide">
              Status
            </p>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold mt-1 ${isActive ? "bg-success/15 text-success" : "bg-danger/15 text-danger"}`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${isActive ? "bg-success" : "bg-danger"}`}
              />
              {isActive ? "Active" : "Inactive"}
            </span>
          </div>
        </div>

        {/* ID card */}
        <div className="card p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-700 flex items-center justify-center shrink-0">
            <i className="mgc_hashtag_line text-2xl text-slate-500" />
          </div>
          <div>
            <p className="text-xs text-slate-500 uppercase tracking-wide">
              Record ID
            </p>
            <p className="font-semibold text-slate-800 dark:text-slate-100 mt-0.5 font-mono">
              #{selectedMaster.id}
            </p>
          </div>
        </div>
      </div>

      {/* ── Description ── */}
      <div className="card p-6">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-700 flex items-center justify-center">
            <i className="mgc_document_line text-slate-500" />
          </div>
          <h5 className="font-semibold text-slate-700 dark:text-slate-200">
            Description
          </h5>
        </div>

        {selectedMaster.description ? (
          <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed bg-slate-50 dark:bg-slate-800/60 rounded-xl p-4">
            {selectedMaster.description}
          </p>
        ) : (
          <div className="py-8 text-center text-slate-400">
            <i className="mgc_document_line text-4xl block mb-2 opacity-40" />
            <p className="text-sm">No description provided</p>
          </div>
        )}

        {/* Timestamps */}
        {(selectedMaster.created_at || selectedMaster.updated_at) && (
          <div className="flex flex-wrap gap-6 mt-5 pt-5 border-t dark:border-slate-700 text-xs text-slate-400">
            {selectedMaster.created_at && (
              <span className="flex items-center gap-1.5">
                <i className="mgc_calendar_line" />
                Created:{" "}
                {new Date(selectedMaster.created_at).toLocaleDateString(
                  "en-IN",
                  { day: "2-digit", month: "short", year: "numeric" },
                )}
              </span>
            )}
            {selectedMaster.updated_at && (
              <span className="flex items-center gap-1.5">
                <i className="mgc_refresh_1_line" />
                Updated:{" "}
                {new Date(selectedMaster.updated_at).toLocaleDateString(
                  "en-IN",
                  { day: "2-digit", month: "short", year: "numeric" },
                )}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ProjectsMasterDetail;
