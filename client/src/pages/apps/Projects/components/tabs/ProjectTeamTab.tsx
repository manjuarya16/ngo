import { useEffect, useRef, useState } from "react";
import type {
  ProjectDropdownItem,
  ProjectTeamMember,
  ProjectTeamTabProps,
  MemberFormProps,
} from "@/interface/projectManagementInterface";
import {
  AddRowButton,
  DeleteIconButton,
  Field,
  SelectField,
} from "../shared/ProjectFormComponents";
import { showConfirmDialog } from "@/utils/swalAlert";

const statusBadge = (s?: string) => {
  if (s === "active") return "bg-success/15 text-success";
  if (s === "completed") return "bg-info/15 text-info";
  if (s === "inactive") return "bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-300";
  return "bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-300";
};

const ROLE_REGEX = /^[a-zA-Z][a-zA-Z\s&'-]*$/;

const validateRole = (role: string): string | null => {
  if (!role || !role.trim()) return null; // role is optional
  if (!ROLE_REGEX.test(role.trim())) return "Role must contain letters only, no numbers or special characters";
  return null;
};

const emptyMember = (): ProjectTeamMember => ({
  assigned_date: "",
  status: "active",
});

const MemberForm = ({
  draft,
  volunteerOptions,
  onChange,
  onConfirm,
  onCancel,
  label,
  confirmLabel,
  errors = {},
  rowIndex,
}: MemberFormProps) => {
  const [roleError, setRoleError] = useState<string | null>(null);

  const hoursError =
    draft.hours_logged !== undefined &&
    draft.hours_logged !== "" &&
    Number(draft.hours_logged) < 0;

  const endDateError =
    draft.assigned_date && draft.end_date && draft.end_date < draft.assigned_date
      ? "End date cannot be before assigned date"
      : errors[`team[${rowIndex}].end_date`];

  return (
    <div className="border rounded-lg p-4 dark:border-gray-700 bg-slate-50 dark:bg-slate-800/40">
      <div className="flex justify-between items-center mb-4">
        <h4 className="text-sm font-semibold text-slate-600 dark:text-slate-300">{label}</h4>
        <button type="button" onClick={onCancel} className="text-danger hover:opacity-80">
          <i className="mgc_close_line text-lg" />
        </button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-medium mb-1">Team Member / Staff <span className="text-danger">*</span></label>
          <select
            className={`form-select w-full${errors[`team[${rowIndex}].volunteer_id`] ? " border-red-500" : ""}`}
            value={draft.volunteer_id ?? ""}
            onChange={(e) => {
              const found = volunteerOptions.find((v) => String(v.value) === String(e.target.value));
              onChange({ volunteer_id: e.target.value, member_name: found?.label || "" });
            }}
          >
            <option value="">Select member</option>
            {volunteerOptions.map((v, idx) => (
              <option key={`${v.value}_${idx}`} value={v.value}>{v.label}</option>
            ))}
          </select>
          {errors[`team[${rowIndex}].volunteer_id`] && (
            <p className="text-red-500 text-xs mt-1">{errors[`team[${rowIndex}].volunteer_id`]}</p>
          )}
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Role</label>
          <input
            className={`form-input w-full${roleError || errors[`team[${rowIndex}].role`] ? " border-red-500" : ""}`}
            value={draft.role ?? ""}
            onChange={(e) => {
              onChange({ role: e.target.value });
              setRoleError(validateRole(e.target.value));
            }}
            onBlur={(e) => setRoleError(validateRole(e.target.value))}
          />
          {(roleError || errors[`team[${rowIndex}].role`]) && (
            <p className="text-red-500 text-xs mt-1">{roleError || errors[`team[${rowIndex}].role`]}</p>
          )}
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Assigned Date</label>
          <input
            type="date"
            className={`form-input w-full${errors[`team[${rowIndex}].assigned_date`] ? " border-red-500" : ""}`}
            value={draft.assigned_date ?? ""}
            onChange={(e) => onChange({ assigned_date: e.target.value, end_date: "" })}
          />
          {errors[`team[${rowIndex}].assigned_date`] && (
            <p className="text-red-500 text-xs mt-1">{errors[`team[${rowIndex}].assigned_date`]}</p>
          )}
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">End Date</label>
          <input
            type="date"
            className={`form-input w-full${endDateError ? " border-red-500" : ""}`}
            value={draft.end_date ?? ""}
            min={draft.assigned_date || undefined}
            onChange={(e) => onChange({ end_date: e.target.value })}
          />
          {endDateError && (
            <p className="text-red-500 text-xs mt-1">{endDateError}</p>
          )}
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Hours Logged</label>
          <input
            type="number"
            min="0"
            step="0.5"
            className={`form-input w-full${
              errors[`team[${rowIndex}].hours_logged`] ||
              (draft.hours_logged !== undefined && draft.hours_logged !== "" && Number(draft.hours_logged) < 0)
                ? " border-red-500"
                : ""
            }`}
            value={draft.hours_logged ?? ""}
            onChange={(e) => onChange({ hours_logged: e.target.value })}
            onBlur={(e) => {
              const val = Number(e.target.value);
              if (e.target.value !== "" && val < 0) {
                onChange({ hours_logged: "0" });
              }
            }}
          />
          {(draft.hours_logged !== undefined && draft.hours_logged !== "" && Number(draft.hours_logged) < 0) ? (
            <p className="text-red-500 text-xs mt-1">Hours logged cannot be negative</p>
          ) : errors[`team[${rowIndex}].hours_logged`] ? (
            <p className="text-red-500 text-xs mt-1">{errors[`team[${rowIndex}].hours_logged`]}</p>
          ) : null}
        </div>
        <SelectField
          label="Status"
          value={draft.status || "active"}
          options={[
            { label: "Active", value: "active" },
            { label: "Inactive", value: "inactive" },
            { label: "Completed", value: "completed" },
          ]}
          onChange={(value) =>
            onChange({ status: value as ProjectTeamMember["status"] })
          }
        />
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
          disabled={!draft.volunteer_id || !!endDateError || hoursError || !!roleError}
          className="btn bg-primary/20 text-primary hover:bg-primary hover:text-white text-sm disabled:opacity-40"
        >
          <i className="mgc_check_line me-2" />
          {confirmLabel || "Confirm Member"}
        </button>
      </div>
    </div>
  );
};

const ProjectTeamTab = ({
  members,
  volunteers,
  errors = {},
  onAddMember,
  onUpdateMember,
  onDeleteMember,
}: ProjectTeamTabProps) => {
  const [addDraft, setAddDraft] = useState<ProjectTeamMember | null>(null);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editDraft, setEditDraft] = useState<ProjectTeamMember | null>(null);
  const addFormRef = useRef<HTMLDivElement | null>(null);
  const editFormRef = useRef<HTMLDivElement | null>(null);

  const volunteerOptions = volunteers.map((v) => ({
    label: v.label,
    value: String(v.value || v.id),
  }));

  const handleConfirmAdd = () => {
    if (!addDraft?.volunteer_id) return;
    onAddMember(addDraft);
    setAddDraft(null);
  };

  const handleConfirmEdit = () => {
    if (editingIndex === null || !editDraft) return;
    onUpdateMember(editingIndex, editDraft);
    setEditingIndex(null);
    setEditDraft(null);
  };

  const handleStartEdit = (index: number) => {
    setEditingIndex(index);
    setEditDraft({ ...members[index] });
  };

  const handleCancelEdit = () => {
    setEditingIndex(null);
    setEditDraft(null);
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

  const handleDelete = async (index: number) => {
    const result = await showConfirmDialog("Delete Member?", "Are you sure you want to remove this team member?");
    if (result.isConfirmed) onDeleteMember(index);
  };

  const errorList = Object.values(errors);
  return (
    <div className="card p-6">
      {errorList.length > 0 && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 dark:bg-red-900/20 dark:border-red-800 p-3">
          <p className="text-sm font-medium text-red-700 dark:text-red-400 mb-1">Please fix the following errors:</p>
          <ul className="list-disc list-inside space-y-0.5">
            {errorList.map((msg, i) => (
              <li key={i} className="text-xs text-red-600 dark:text-red-400">{msg}</li>
            ))}
          </ul>
        </div>
      )}
      <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
        <div>
          <h3 className="font-semibold text-slate-900 dark:text-white">Project Team</h3>
          <p className="text-sm text-slate-500 mt-1">
            {members.length} member{members.length !== 1 ? "s" : ""} assigned
          </p>
        </div>
      <button
          type="button"
            onClick={() => {
            setAddDraft(emptyMember());
            setEditingIndex(null);
          }}
          className="btn bg-blue-600 text-white" >
          <i className="mgc_add_circle_line me-2"></i>
          Add Member
        </button>
      </div>

      <div className="space-y-4">
        {members.length === 0 && !addDraft && (
          <div className="border border-dashed rounded p-6 text-center text-slate-500 dark:border-slate-700">
            <i className="mgc_group_line text-4xl block mb-2" />
            No team members assigned yet
          </div>
        )}

        {members.length > 0 && (
          <div className="overflow-x-auto border rounded-lg dark:border-slate-700">
            <table className="w-full divide-y divide-slate-200 dark:divide-slate-700 text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800">
                <tr>
                  {["#", "Member / Staff", "Role", "Assigned Date", "End Date", "Hours Logged", "Status", "Actions"].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-300">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                {members.map((member, index) => (
                  <tr key={member.project_volunteer_id || member.id || index} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition">
                    <td className="px-4 py-3 text-slate-500">{index + 1}</td>
                    <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-100">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                          <i className="mgc_user_3_line text-primary text-xs" />
                        </div>
                        <span>{member.member_name || member.volunteer_id || "—"}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{member.role || "—"}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{member.assigned_date || "—"}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{member.end_date || "—"}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{member.hours_logged ?? "—"}</td>
                    <td className="px-4 py-3">
                      {member.status && (
                        <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${statusBadge(member.status)}`}>
                          {member.status}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleStartEdit(index)}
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

        {editingIndex !== null && editDraft && (
          <div ref={editFormRef} className="mt-4">
            <MemberForm
              draft={editDraft}
              volunteerOptions={volunteerOptions}
              onChange={(patch) => setEditDraft((prev) => ({ ...prev!, ...patch }))}
              onConfirm={handleConfirmEdit}
              onCancel={handleCancelEdit}
              label={`Edit Member #${editingIndex + 1}`}
              confirmLabel="Update Member"
              errors={errors}
              rowIndex={editingIndex}
            />
          </div>
        )}
        {addDraft && (
          <div ref={addFormRef} className="mt-4">
            <MemberForm
              draft={addDraft}
              volunteerOptions={volunteerOptions}
              onChange={(patch) => setAddDraft((prev) => ({ ...prev!, ...patch }))}
              onConfirm={handleConfirmAdd}
              onCancel={() => setAddDraft(null)}
              label={`New Member #${members.length + 1}`}
              errors={errors}
              rowIndex={members.length}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default ProjectTeamTab;
