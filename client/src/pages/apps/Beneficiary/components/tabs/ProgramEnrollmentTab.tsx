import { useState, useRef, useEffect } from "react";
import { showConfirmDialog, showErrorAlert } from "@/utils/swalAlert";
import { SquarePen } from "lucide-react";

const today = () => new Date().toISOString().slice(0, 10);

const normalizeApiErrors = (error: any): Record<string, string> => {
  const rawErrors = error?.response?.data?.errors ?? {};
  const normalized: Record<string, string> = {};

  Object.entries(rawErrors).forEach(([key, value]) => {
    if (Array.isArray(value)) {
      normalized[key] = value.join(" ");
    } else if (typeof value === "string") {
      normalized[key] = value;
    } else {
      normalized[key] = JSON.stringify(value);
    }
  });

  return normalized;
};

const validateActivity = (val: string): string | null => {
  if (!val || !val.trim()) return "Please select or enter a Program / Activity";
  if (!/^[a-zA-Z][a-zA-Z\s&'()/-]*$/.test(val.trim())) return "Program / Activity must contain letters only, no numbers";
  return null;
};

const emptyRow = () => ({
  project_id: undefined,
  program_activity: "",
  program_id: undefined,
  enrollment_date: today(),
  assigned_worker: "",
  village_group: "",
  batch_cohort: "",
  status: "active",
});

const getProjectLabel = (projectId: any, projectOptions: any[]) => {
  const project = projectOptions.find(
    (item: any) => String(item.project_id || item.id) === String(projectId),
  );
  return project?.project_name || project?.label || project?.name || "—";
};

const ProgramForm = ({
  draft,
  projects,
  programs,
  volunteers,
  onChange,
  onCancel,
  onConfirm,
  confirmLabel,
  errors,
}: any) => {
  const projectOptions = projects || [];
  const filteredPrograms = (programs || []).filter(
    (program: any) => String(program.project_id) === String(draft.project_id),
  );
  const projectError = errors?.project_id;
  const programError = errors?.program_activity || errors?.program_id;
  const enrollmentDateError = errors?.enrollment_date;
  const statusError = errors?.status;

  return (
    <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 bg-white dark:bg-gray-800">
      <div className="flex justify-between items-center mb-3">
        <h4 className="font-medium text-sm">Program Enrollment</h4>
        <button
          type="button"
          title="Cancel enrollment"
          onClick={onCancel}
          className="text-danger hover:opacity-80"
        >
          <i className="mgc_close_line text-lg" />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-medium mb-1">
            Project <span className="text-red-500">*</span>
          </label>
          <select
            className={`form-select w-full${projectError ? " border-red-500 focus:border-red-500 focus:ring-red-500" : ""}`}
            value={draft.project_id || ""}
            onChange={(e) =>
              onChange({
                project_id: e.target.value || undefined,
                program_id: undefined,
                program_activity: "",
              })
            }
          >
            <option value="">Select project</option>
            {projectOptions.map((project: any, idx: number) => (
              <option
                key={`${project.project_id || project.id || project.project_name}-${idx}`}
                value={project.project_id ?? project.id}
              >
                {project.project_name || project.label || project.name}
              </option>
            ))}
          </select>
          {projectError && (
            <p className="text-xs text-red-500 mt-1">{projectError}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">
            Program / Activity <span className="text-red-500">*</span>
          </label>
          {filteredPrograms && filteredPrograms.length > 0 ? (
            <select
              className={`form-select w-full${programError ? " border-red-500 focus:border-red-500 focus:ring-red-500" : ""}`}
              value={draft.program_id || ""}
              onChange={(e) => {
                const selected = filteredPrograms.find(
                  (p: any) => String(p.program_id || p.id) === e.target.value,
                );
                onChange({
                  program_activity: selected?.program_name || selected?.name || "",
                  program_id: selected
                    ? String(selected.program_id || selected.id || "")
                    : undefined,
                });
              }}
              disabled={!draft.project_id}
            >
              <option value="">
                {draft.project_id
                  ? "Select program / activity"
                  : "Select project first"}
              </option>
              {filteredPrograms.map((p: any, idx: number) => (
                <option
                  key={`${p.program_id || p.id || p.program_name}-${idx}`}
                  value={p.program_id || p.id}
                >
                  {p.program_name}
                </option>
              ))}
            </select>
          ) : draft && !draft.project_id ? (
            <input
              className={`form-input w-full${programError ? " border-red-500 focus:border-red-500 focus:ring-red-500" : ""}`}
              placeholder="Select a project first"
              value={draft.program_activity || ""}
              onChange={(e) => onChange({ program_activity: e.target.value })}
              disabled
            />
          ) : (
            <input
              className={`form-input w-full${programError ? " border-red-500 focus:border-red-500 focus:ring-red-500" : ""}`}
              placeholder="e.g. Sewing training"
              value={draft.program_activity || ""}
              onChange={(e) => onChange({ program_activity: e.target.value })}
              onBlur={(e) => {
                if (e.target.value && !/[a-zA-Z]/.test(e.target.value)) {
                  onChange({ program_activity: e.target.value });
                }
              }}
            />
          )}
          {programError && (
            <p className="text-xs text-red-500 mt-1">{programError}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">
            Enrollment Date <span className="text-red-500">*</span>
          </label>
          <input
            type="date"
            className={`form-input w-full${enrollmentDateError ? " border-red-500 focus:border-red-500 focus:ring-red-500" : ""}`}
            value={draft.enrollment_date || today()}
            onChange={(e) => onChange({ enrollment_date: e.target.value })}
          />
          {enrollmentDateError && (
            <p className="text-xs text-red-500 mt-1">{enrollmentDateError}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">
            Assigned Worker
          </label>
          <select
            className="form-select w-full"
            value={draft.assigned_worker || ""}
            onChange={(e) => onChange({ assigned_worker: e.target.value })}
          >
            <option value="">Select worker</option>
            {volunteers &&
              volunteers.map((v: any, idx: number) => (
                <option
                  key={`${v.id || v.label || v.name}-${idx}`}
                  value={v.label || v.name}
                >
                  {v.label || v.name}
                </option>
              ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">
            Village / Group
          </label>
          <input
            className="form-input w-full"
            placeholder="Village or area"
            value={draft.village_group || ""}
            onChange={(e) => onChange({ village_group: e.target.value })}
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">
            Batch / Cohort
          </label>
          <input
            className="form-input w-full"
            placeholder="e.g. Batch 4"
            value={draft.batch_cohort || ""}
            onChange={(e) => onChange({ batch_cohort: e.target.value })}
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">
            Status <span className="text-red-500">*</span>
          </label>
          <select
            className={`form-select w-full${statusError ? " border-red-500 focus:border-red-500 focus:ring-red-500" : ""}`}
            value={draft.status || "active"}
            onChange={(e) => onChange({ status: e.target.value })}
          >
            <option value="active">active</option>
            <option value="completed">completed</option>
            <option value="dropped">dropped</option>
          </select>
        </div>
      </div>

      <div className="flex justify-end mt-4 gap-2">
        <button
          type="button"
          title="Cancel enrollment"
          onClick={onCancel}
          className="btn bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 border border-gray-300 dark:border-gray-600"
        >
          Cancel
        </button>

        <button
          className="btn bg-blue-600 text-white"
          type="button"
          title={confirmLabel || "Save enrollment"}
          onClick={onConfirm}
        >
          {confirmLabel || "Confirm"}
        </button>
      </div>
    </div>
  );
};

const ProgramEnrollmentTab = ({
  enrollments = [],
  projects = [],
  programs = [],
  volunteers = [],
  onAdd,
  onUpdate,
  onDelete,
  canEdit = true,
}: any) => {
  const [addDraft, setAddDraft] = useState<any>(null);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editDraft, setEditDraft] = useState<any>(null);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const addFormRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (addDraft && addFormRef.current) {
      try {
        addFormRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
      } catch (e) {
        // ignore in environments where scrollIntoView options aren't supported
        addFormRef.current.scrollIntoView();
      }
    }
  }, [addDraft]);

  const editFormRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (editDraft && editFormRef.current) {
      try {
        editFormRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
      } catch (e) {
        editFormRef.current.scrollIntoView();
      }
    }
  }, [editDraft]);

  const handleConfirmAdd = async () => {
    if (!addDraft) return;
    setFormErrors({});
    if (!addDraft.project_id) {
      setFormErrors({ project_id: "Please select a Project" });
      return;
    }
    const activityVal = addDraft.program_id ? null : validateActivity(addDraft.program_activity || "");
    if (activityVal) {
      setFormErrors({ program_activity: activityVal });
      return;
    }
    try {
      await onAdd(addDraft);
      setAddDraft(null);
    } catch (error: any) {
      const apiErrors = normalizeApiErrors(error);
      if (Object.keys(apiErrors).length) {
        setFormErrors(apiErrors);
        return;
      }
      showErrorAlert("Error", "Unable to add enrollment.", error);
    }
  };

  const handleConfirmEdit = async () => {
    if (editingIndex === null || !editDraft) return;
    setFormErrors({});
    if (!editDraft.project_id) {
      setFormErrors({ project_id: "Please select a Project" });
      return;
    }
    const activityValEdit = editDraft.program_id ? null : validateActivity(editDraft.program_activity || "");
    if (activityValEdit) {
      setFormErrors({ program_activity: activityValEdit });
      return;
    }
    try {
      await onUpdate(editingIndex, editDraft);
      setEditingIndex(null);
      setEditDraft(null);
    } catch (error: any) {
      const apiErrors = normalizeApiErrors(error);
      if (Object.keys(apiErrors).length) {
        setFormErrors(apiErrors);
        return;
      }
      showErrorAlert("Error", "Unable to update enrollment.", error);
    }
  };

  const handleDelete = async (index: number) => {
    const result = await showConfirmDialog(
      "Delete enrollment?",
      "Are you sure you want to remove this enrollment?",
    );
    if (result.isConfirmed) onDelete(index);
  };

  return (
    <div className="card p-6">
      <div className="flex justify-between items-center mb-4">
        <div>
          <h3 className="font-semibold">Program Enrollment</h3>
          <p className="text-sm text-slate-500 mt-1">
            {enrollments.length} enrollment{enrollments.length !== 1 ? "s" : ""}
          </p>
        </div>
        {canEdit && (
          <button
            className="btn bg-blue-600 text-white"
            onClick={() => {
              setAddDraft(emptyRow());
              setEditingIndex(null);
            }}
          >
            <i className="mgc_add_line me-2"></i>
            Add Enrollment
          </button>
        )}
      </div>

      {enrollments.length === 0 && !addDraft && (
        <div className="border border-dashed rounded p-6 text-center text-slate-500 mb-6">
          No program enrollments yet
        </div>
      )}

      {editingIndex !== null && editDraft && (
        <div ref={editFormRef} className="mb-6">
          <ProgramForm
            draft={editDraft}
            projects={projects}
            programs={programs}
            volunteers={volunteers}
            errors={formErrors}
            onChange={(patch: any) => setEditDraft((p: any) => ({ ...p, ...patch }))}
            onCancel={() => {
              setEditingIndex(null);
              setEditDraft(null);
            }}
            onConfirm={handleConfirmEdit}
            confirmLabel="Save"
          />
        </div>
      )}

      {enrollments.length > 0 && (
        <div className="overflow-x-auto mb-6">
          <table className="w-full text-sm">
            <thead className="bg-transparent border-b border-gray-200 dark:border-gray-700">
              <tr>
                {[
                  "#",
                  "Project",
                  "Program / Activity",
                  "Enrollment Date",
                  "Assigned Worker",
                  "Batch",
                  "Status",
                  "Action",
                ].map((h) => (
                  <th
                    key={h}
                    className="px-4 py-3 text-left text-xs font-semibold text-slate-500"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {enrollments.map((en: any, idx: number) => {
                if (editingIndex === idx && editDraft) {
                  return null;
                }

                return (
                  <tr key={en.id || idx} className="hover:bg-slate-50">
                    <td className="px-4 py-3">{idx + 1}</td>
                    <td className="px-4 py-3">
                      {getProjectLabel(en.project_id, projects)}
                    </td>
                    <td className="px-4 py-3">{en.program_activity || "—"}</td>
                    <td className="px-4 py-3">{en.enrollment_date || "—"}</td>
                    <td className="px-4 py-3">{en.assigned_worker || "—"}</td>
                    <td className="px-4 py-3">{en.batch_cohort || "—"}</td>
                    <td className="px-4 py-3">{en.status || "—"}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1">
                        {canEdit && (
                          <>
                            <button
                              type="button"
                              title="Edit enrollment"
                              onClick={() => {
                                setEditingIndex(idx);
                                setEditDraft({
                                  ...en,
                                  enrollment_date: en.enrollment_date
                                    ? new Date(en.enrollment_date)
                                      .toISOString()
                                      .slice(0, 10)
                                    : today(),
                                });
                                setAddDraft(null);
                              }}
                              className="w-8 h-8 flex items-center justify-center"
                            >
                              <SquarePen className="w-4 h-4 text-blue-600" />
                            </button>
                            <button
                              type="button"
                              title="Delete enrollment"
                              onClick={() => handleDelete(idx)}
                              className="w-8 h-8 flex items-center justify-center text-danger"
                            >
                              <i className="mgc_delete_bin_line" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {addDraft && (
        <div ref={addFormRef}>
          <ProgramForm
            draft={addDraft}
            projects={projects}
            programs={programs}
            volunteers={volunteers}
            errors={formErrors}
            onChange={(patch: any) =>
              setAddDraft((p: any) => ({ ...p, ...patch }))
            }
            onCancel={() => setAddDraft(null)}
            onConfirm={handleConfirmAdd}
          />
        </div>
      )}
    </div>
  );
};

export default ProgramEnrollmentTab;
