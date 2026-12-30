import { useEffect, useRef, useState } from "react";
import type { ProjectMilestone, MilestonesTabProps, MilestoneFormProps } from "@/interface/projectManagementInterface";
import { AddRowButton, DeleteIconButton, today } from "../shared/ProjectFormComponents";
import { showConfirmDialog } from "@/utils/swalAlert";

const STATUS_OPTIONS = [
  { label: "Pending", value: "pending" },
  { label: "In Progress", value: "in_progress" },
  { label: "Completed", value: "completed" },
  { label: "Delayed", value: "delayed" },
];

const PRIORITY_OPTIONS = [
  { label: "Low", value: "low" },
  { label: "Medium", value: "medium" },
  { label: "High", value: "high" },
  { label: "Critical", value: "critical" },
];

const statusBadge = (s?: string) => {
  if (s === "completed") return "bg-success/15 text-success";
  if (s === "in_progress") return "bg-info/15 text-info";
  if (s === "delayed") return "bg-danger/15 text-danger";
  return "bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-300";
};

const priorityBadge = (p?: string) => {
  if (p === "critical") return "bg-danger/15 text-danger";
  if (p === "high") return "bg-warning/15 text-warning";
  if (p === "medium") return "bg-info/15 text-info";
  return "bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-300";
};

const emptyMilestone = (): ProjectMilestone => ({
  status: "pending",
  priority: "medium",
  due_date: today(),
  target_date: today(),
});

const validateTitle = (val: string): string | null => {
  if (!val || !val.trim()) return "Milestone Title is required";
  if (!/^[a-zA-Z0-9][a-zA-Z0-9\s&'()/:,-]*$/.test(val.trim())) return "Milestone Title must start with a letter or number";
  return null;
};

/* ─── Milestone inline form ─── */
const MilestoneForm = ({
  draft,
  users,
  onChange,
  onConfirm,
  onCancel,
  label,
  confirmLabel,
  errors = {},
  rowIndex = 0,
}: MilestoneFormProps) => {
  const [titleError, setTitleError] = useState<string | null>(null);
  return (
  <div className="border rounded-lg p-4 dark:border-gray-700 bg-slate-50 dark:bg-slate-800/40">
    <div className="flex justify-between items-center mb-4">
      <h4 className="text-sm font-semibold text-slate-600 dark:text-slate-300">{label}</h4>
      <button type="button" onClick={onCancel} className="text-danger hover:opacity-80">
        <i className="mgc_close_line text-lg" />
      </button>
    </div>
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div className="md:col-span-3">
        <label className="block text-xs font-medium mb-1">
          Milestone Title <span className="text-danger">*</span>
        </label>
        <input
          className={`form-input w-full${titleError || errors[`milestones[${rowIndex}].milestone_title`] ? " border-red-500" : ""}`}
          placeholder="Clear, measurable milestone statement"
          value={draft.milestone_title || ""}
          onChange={(e) => {
            onChange({ milestone_title: e.target.value });
            setTitleError(validateTitle(e.target.value));
          }}
          onBlur={(e) => setTitleError(validateTitle(e.target.value))}
        />
        {(titleError || errors[`milestones[${rowIndex}].milestone_title`]) && (
          <p className="text-red-500 text-xs mt-1">{titleError || errors[`milestones[${rowIndex}].milestone_title`]}</p>
        )}
      </div>
      <div>
        <label className="block text-xs font-medium mb-1">Due Date <span className="text-danger">*</span></label>
        <input
          type="date"
          className={`form-input w-full${errors[`milestones[${rowIndex}].due_date`] ? " border-red-500" : ""}`}
          value={draft.due_date || draft.target_date || today()}
          onChange={(e) =>
            onChange({ due_date: e.target.value, target_date: e.target.value })
          }
        />
        {errors[`milestones[${rowIndex}].due_date`] && (
          <p className="text-red-500 text-xs mt-1">{errors[`milestones[${rowIndex}].due_date`]}</p>
        )}
      </div>
      <div>
        <label className="block text-xs font-medium mb-1">Responsible Person</label>
        <select
          className="form-select w-full"
          value={draft.responsible_person_id || ""}
          onChange={(e) => {
            const found = users.find((u) => String(u.id) === e.target.value);
            onChange({
              responsible_person_id: e.target.value,
              responsible_person_name: found?.label || "",
            });
          }}
        >
          <option value="">Select person</option>
          {users.map((u) => (
            <option key={u.id} value={u.id}>{u.label}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-xs font-medium mb-1">Status</label>
        <select
          className="form-select w-full"
          value={draft.status || "pending"}
          onChange={(e) =>
            onChange({ status: e.target.value as ProjectMilestone["status"] })
          }
        >
          {STATUS_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-xs font-medium mb-1">Priority</label>
        <select
          className="form-select w-full"
          value={draft.priority || "medium"}
          onChange={(e) =>
            onChange({ priority: e.target.value as ProjectMilestone["priority"] })
          }
        >
          {PRIORITY_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-xs font-medium mb-1">Estimated Hours</label>
        <input
          type="number"
          min="0"
          step="1"
          className={`form-input w-full${errors[`milestones[${rowIndex}].estimated_hours`] ? " border-red-500" : ""}`}
          placeholder="e.g. 8"
          value={draft.estimated_hours || ""}
          onChange={(e) => {
            const val = e.target.value;
            if (val === "" || /^\d+$/.test(val)) onChange({ estimated_hours: val });
          }}
        />
        {errors[`milestones[${rowIndex}].estimated_hours`] && (
          <p className="text-red-500 text-xs mt-1">{errors[`milestones[${rowIndex}].estimated_hours`]}</p>
        )}
      </div>
      <div className="md:col-span-3">
        <label className="block text-xs font-medium mb-1">Description</label>
        <textarea
          className="form-input w-full"
          rows={2}
          placeholder="Any issues, dependencies, or context"
          value={draft.description || draft.milestone_description || ""}
          onChange={(e) =>
            onChange({ description: e.target.value, milestone_description: e.target.value })
          }
        />
      </div>
    </div>
    <div className="flex justify-end mt-4 gap-2">
      <button
        type="button"
        onClick={onCancel}
        className="btn bg-slate-100 text-slate-600 hover:bg-slate-200 text-sm dark:bg-slate-700 dark:text-slate-300"
      >
        Cancel
      </button>
      <button
        type="button"
        onClick={onConfirm}
        disabled={!!validateTitle(draft.milestone_title || "")}
        className="btn bg-primary/20 text-primary hover:bg-primary hover:text-white text-sm disabled:opacity-40"
      >
        <i className="mgc_check_line me-2" />
        {confirmLabel || "Confirm Milestone"}
      </button>
    </div>
  </div>
  );
};

/* ─── Main component ─── */
const MilestonesTab = ({ milestones, users, errors = {}, onAdd, onUpdate, onDelete }: MilestonesTabProps) => {
  const [addDraft, setAddDraft] = useState<ProjectMilestone | null>(null);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editDraft, setEditDraft] = useState<ProjectMilestone | null>(null);
  const addFormRef = useRef<HTMLDivElement | null>(null);
  const editFormRef = useRef<HTMLDivElement | null>(null);
  const errorList = Object.values(errors);

  const staffUsers = users.filter(
    (u) => u.member_type === "user" || (u.user_id !== null && u.user_id !== undefined)
  );

  const handleConfirmAdd = () => {
    if (validateTitle(addDraft?.milestone_title || "")) return;
    onAdd(addDraft!);
    setAddDraft(null);
  };

  const handleConfirmEdit = () => {
    if (editingIndex === null || !editDraft || validateTitle(editDraft.milestone_title || "")) return;
    onUpdate(editingIndex, editDraft);
    setEditingIndex(null);
    setEditDraft(null);
  };

  const handleDelete = async (index: number) => {
    const result = await showConfirmDialog("Delete Milestone?", "Are you sure you want to delete this milestone?");
    if (result.isConfirmed) onDelete(index);
  };

  useEffect(() => {
    if (addDraft && addFormRef.current) {
      addFormRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [addDraft]);

  useEffect(() => {
    if (editingIndex !== null && editFormRef.current) {
      editFormRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [editingIndex]);

  return (
    <div className="card p-6 space-y-4">
      {errorList.length > 0 && (
        <div className="rounded-lg border border-red-200 bg-red-50 dark:bg-red-900/20 dark:border-red-800 p-3">
          <p className="text-sm font-medium text-red-700 dark:text-red-400 mb-1">Please fix the following errors:</p>
          <ul className="list-disc list-inside space-y-0.5">
            {errorList.map((msg, i) => (
              <li key={i} className="text-xs text-red-600 dark:text-red-400">{msg}</li>
            ))}
          </ul>
        </div>
      )}
      <div className="flex justify-between items-center">
        <div>
          <h3 className="font-semibold text-slate-900 dark:text-white">Milestones</h3>
          <p className="text-sm text-slate-500 mt-1">
            {milestones.length} milestone{milestones.length !== 1 ? "s" : ""}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setAddDraft(emptyMilestone());
            setEditingIndex(null);
            setEditDraft(null);
          }}
          className="btn bg-blue-600 text-white"
        >
          <i className="mgc_add_circle_line me-3" /> Add Milestone
        </button>
      </div>

      {/* Empty state */}
      {milestones.length === 0 && !addDraft && (
        <div className="border border-dashed rounded p-8 text-center text-slate-500 dark:border-slate-700">
          <i className="mgc_flag_4_line text-4xl block mb-2" />
          No milestones yet. Add your first milestone.
        </div>
      )}

      {/* Saved milestones listing */}
      {milestones.length > 0 && (
        <div className="overflow-x-auto border rounded-lg dark:border-slate-700">
          <table className="w-full divide-y divide-slate-200 dark:divide-slate-700 text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800">
              <tr>
                {["#", "Milestone Title", "Due Date", "Responsible Person", "Est. Hours", "Status", "Priority", "Actions"].map((h) => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-300">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
              {milestones.map((milestone, index) => (
                  <tr key={milestone.milestone_id || milestone.id || index} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition">
                    <td className="px-4 py-3 text-slate-500">{index + 1}</td>
                    <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-100">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded bg-primary/10 flex items-center justify-center shrink-0">
                          <i className="mgc_flag_4_line text-primary text-xs" />
                        </div>
                        <span>{milestone.milestone_title || "—"}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      {milestone.due_date || milestone.target_date || "—"}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      {milestone.responsible_person_name || "—"}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      {milestone.estimated_hours ? `${milestone.estimated_hours}h` : "—"}
                    </td>
                    <td className="px-4 py-3">
                      {milestone.status && (
                        <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${statusBadge(milestone.status)}`}>
                          {STATUS_OPTIONS.find((option) => option.value === milestone.status)?.label || milestone.status}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {milestone.priority && (
                        <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${priorityBadge(milestone.priority)}`}>
                          {milestone.priority}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingIndex(index);
                            setEditDraft({ ...milestone });
                            setAddDraft(null);
                          }}
                          className="w-8 h-8 flex items-center justify-center rounded hover:bg-primary/10 text-primary transition"
                          title="Edit"
                        >
                          <i className="mgc_edit_line text-base" />
                        </button>
                        <DeleteIconButton onClick={() => handleDelete(index)} />
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Edit milestone form */}
      {editingIndex !== null && editDraft && (
        <div ref={editFormRef} className="mt-4">
          <MilestoneForm
            draft={editDraft}
            users={staffUsers}
            onChange={(patch) => setEditDraft((prev) => ({ ...prev!, ...patch }))}
            onConfirm={handleConfirmEdit}
            onCancel={() => { setEditingIndex(null); setEditDraft(null); }}
            label={`Edit Milestone #${editingIndex + 1}`}
            confirmLabel="Update Milestone"
            errors={errors}
            rowIndex={editingIndex}
          />
        </div>
      )}

      {/* Add new milestone form */}
      {addDraft && (
        <div ref={addFormRef}>
          <MilestoneForm
            draft={addDraft}
            users={staffUsers}
            onChange={(patch) => setAddDraft((prev) => ({ ...prev!, ...patch }))}
            onConfirm={handleConfirmAdd}
            onCancel={() => setAddDraft(null)}
            label={`New Milestone #${milestones.length + 1}`}
            errors={errors}
            rowIndex={milestones.length}
          />
        </div>
      )}
    </div>
  );
};

export default MilestonesTab;
