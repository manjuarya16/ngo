import type {
  ProjectMilestone,
  MilestonesTabProps,
} from "@/interface/projectManagementInterface";
import {
  AddRowButton,
  DeleteIconButton,
  Field,
  SelectField,
  TextAreaField,
} from "../shared/ProjectFormComponents";
import { statusBadgeClass } from "../shared/ProjectFormComponents";
import {
  validateMilestone,
  getFirstValidationMessage,
} from "@/pages/apps/ProjectExecution/validation";
import { showErrorAlert } from "@/utils/swalAlert";

const statusOptions = [
  { label: "Pending", value: "pending" },
  { label: "In Progress", value: "in_progress" },
  { label: "Completed", value: "completed" },
  { label: "Delayed", value: "delayed" },
];

const MilestonesTab = ({
  milestones,
  onAdd,
  onUpdate,
  onDelete,
}: MilestonesTabProps) => {
  const update = (index: number, patch: Partial<ProjectMilestone>) => {
    const updatedMilestone = { ...milestones[index], ...patch };

    // Validate on blur for milestone_title
    if (patch.milestone_title !== undefined) {
      const validation = validateMilestone(updatedMilestone);
      if (!validation.isValid && validation.errors.milestone_title) {
        showErrorAlert("Validation Error", validation.errors.milestone_title);
      }
    }

    onUpdate(index, updatedMilestone);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="font-semibold">Milestones</h3>
          <p className="text-sm text-slate-500 mt-1">
            {milestones.length} milestone(s) — track key project checkpoints
          </p>
        </div>
        <AddRowButton label="Add Milestone" onClick={() => onAdd({ status: "pending", priority: "medium" })} />
      </div>

      {milestones.length === 0 ? (
        <div className="border border-dashed rounded p-8 text-center text-slate-500">
          <i className="mgc_flag_4_line text-4xl block mb-2" />
          No milestones yet. Add your first milestone.
        </div>
      ) : (
        <div className="overflow-x-auto rounded border dark:border-gray-700">
          <table className="w-full divide-y divide-gray-200 dark:divide-gray-700 text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800">
              <tr>
                {[
                  "#",
                  "Title",
                  "Target Date",
                  "Completion Date",
                  "Status",
                  "Actions",
                ].map((h) => (
                  <th
                    key={h}
                    className="px-3 py-3 text-left font-semibold text-gray-700 dark:text-gray-300"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
              {milestones.map((m, index) => (
                <tr
                  key={m.milestone_id || m.id || index}
                  className="hover:bg-slate-50 dark:hover:bg-slate-800/50"
                >
                  <td className="px-3 py-3 text-slate-500">
                    {m.sequence_no || index + 1}
                  </td>
                  <td className="px-3 py-3 font-medium min-w-[180px]">
                    <input
                      className="form-input w-full text-sm"
                      value={m.milestone_title || ""}
                      placeholder="Milestone title"
                      onChange={(e) =>
                        update(index, { milestone_title: e.target.value })
                      }
                      onBlur={() => {
                        const validation = validateMilestone(m);
                        if (
                          !validation.isValid &&
                          validation.errors.milestone_title
                        ) {
                          showErrorAlert(
                            "Validation Error",
                            validation.errors.milestone_title,
                          );
                        }
                      }}
                    />
                  </td>
                  <td className="px-3 py-3 min-w-[140px]">
                    <input
                      type="date"
                      className="form-input w-full text-sm"
                      value={m.target_date || ""}
                      onChange={(e) =>
                        update(index, { target_date: e.target.value })
                      }
                    />
                  </td>
                  <td className="px-3 py-3 min-w-[140px]">
                    <input
                      type="date"
                      className="form-input w-full text-sm"
                      value={m.completion_date || ""}
                      onChange={(e) =>
                        update(index, { completion_date: e.target.value })
                      }
                    />
                  </td>
                  <td className="px-3 py-3 min-w-[130px]">
                    <select
                      className="form-select w-full text-sm"
                      value={m.status || "pending"}
                      onChange={(e) =>
                        update(index, {
                          status: e.target.value as ProjectMilestone["status"],
                        })
                      }
                    >
                      {statusOptions.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-3 py-3">
                    <DeleteIconButton onClick={() => onDelete(index)} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Expanded detail editor for description/remarks */}
      {milestones.map((m, index) =>
        m.milestone_title ? (
          <details
            key={`detail-${m.milestone_id || index}`}
            className="border rounded p-3 dark:border-gray-700"
          >
            <summary className="cursor-pointer text-sm font-medium text-slate-600 dark:text-slate-300">
              #{m.sequence_no || index + 1} {m.milestone_title} — expand for
              description & remarks
            </summary>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
              <TextAreaField
                label="Description"
                value={m.milestone_description}
                onChange={(value) =>
                  update(index, { milestone_description: value })
                }
              />
              <Field
                label="Remarks"
                value={m.remarks}
                onChange={(value) => update(index, { remarks: value })}
              />
            </div>
          </details>
        ) : null,
      )}
    </div>
  );
};

export default MilestonesTab;
