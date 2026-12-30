import { useEffect, useRef, useState } from "react";
import type {
  BeneficiaryTabProps,
  ProjectBeneficiaryLink,
  BeneficiaryFormProps,
  ProjectProgram,
} from "@/interface/projectManagementInterface";
import {
  AddRowButton,
  DeleteIconButton,
  SelectField,
} from "../shared/ProjectFormComponents";
import { beneficiaryService } from "@/store/beneficiaryStore";
import { handleErrorResponse, showConfirmDialog } from "@/utils/swalAlert";

const statusColor = (s?: string) => {
  if (s === "active") return "bg-success/15 text-success";
  if (s === "completed") return "bg-info/15 text-info";
  return "bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-300";
};

const emptyRow = (): ProjectBeneficiaryLink => ({
  enrollment_date: new Date().toISOString().slice(0, 10),
  status: "active",
});

/* ─── Beneficiary inline form ─── */
const BeneficiaryForm = ({
  draft,
  mergedBeneficiaryOptions,
  beneficiaryOptions,
  fetchedBeneficiaries,
  mergedBenefMap,
  volunteerOptions,
  volunteers,
  programOptions,
  programs,
  onChange,
  onConfirm,
  onCancel,
  label,
  confirmLabel,
}: BeneficiaryFormProps & { programOptions: string[]; programs: ProjectProgram[] }) => (
  <div className="border rounded-lg p-4 dark:border-gray-700 bg-slate-50 dark:bg-slate-800/40">
    <div className="flex justify-between items-center mb-4">
      <h4 className="font-medium text-sm">{label}</h4>
      <button type="button" onClick={onCancel} className="text-danger hover:opacity-80">
        <i className="mgc_close_line text-lg" />
      </button>
    </div>
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <SelectField
        label="Beneficiary"
        value={draft.beneficiary_id}
        options={mergedBeneficiaryOptions}
        placeholder="Select beneficiary"
        required
        onChange={(value) => {
          const found =
            beneficiaryOptions.find((b) => String(b.id) === value) ||
            fetchedBeneficiaries.find((b) => b.value === value);
          onChange({
            beneficiary_id: value,
            beneficiary_name:
              (found as any)?.label ||
              mergedBenefMap.get(value)?.label ||
              "",
          });
        }}
      />
        <div>
        <label className="block text-sm font-medium mb-1">Program / Activity</label>
        {programOptions.length > 0 ? (
          <select
            className="form-select w-full"
            value={draft.program_activity || ""}
            onChange={(e) => {
              const selected = programs.find((p) => p.program_name === e.target.value);
              onChange({
                program_activity: e.target.value,
                program_id: selected?.program_id || undefined,
              });
            }}
          >
            <option value="">Select a program / activity</option>
            {programOptions.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        ) : (
          <input
            className="form-input w-full"
            placeholder="e.g. Sewing training, SHG enrollment"
            value={draft.program_activity || ""}
            onChange={(e) => onChange({ program_activity: e.target.value })}
          />
        )}
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Enrolment Date</label>
        <input
          type="date"
          className="form-input w-full"
          value={draft.enrollment_date || ""}
          onChange={(e) => onChange({ enrollment_date: e.target.value })}
        />
      </div>
      <SelectField
        label="Assigned Worker"
        value={draft.assigned_worker}
        options={volunteerOptions}
        placeholder="Select worker"
        onChange={(value) => {
          const found = volunteers.find((v) => String(v.id) === value);
          onChange({ assigned_worker: found?.label || value });
        }}
      />
      <div>
        <label className="block text-sm font-medium mb-1">Village / Group</label>
        <input
          className="form-input w-full"
          placeholder="Village or area"
          value={draft.village_group || ""}
          onChange={(e) => onChange({ village_group: e.target.value })}
        />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Batch / Cohort</label>
        <input
          className="form-input w-full"
          placeholder="e.g. Batch 4 — Aug 2024"
          value={draft.batch_cohort || ""}
          onChange={(e) => onChange({ batch_cohort: e.target.value })}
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
        disabled={!draft.beneficiary_id}
        className="btn bg-primary/20 text-sm font-medium text-primary hover:text-white hover:bg-primary disabled:opacity-40"
      >
        <i className="mgc_check_line me-2" />
        {confirmLabel || "Confirm Enrolment"}
      </button>
    </div>
  </div>
);

/* ─── Main component ─── */
const BeneficiaryTab = ({
  beneficiaries,
  beneficiaryOptions,
  volunteers,
  programs = [],
  onAdd,
  onUpdate,
  onDelete,
}: BeneficiaryTabProps & { programs?: ProjectProgram[] }) => {
  const [addDraft, setAddDraft] = useState<ProjectBeneficiaryLink | null>(null);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editDraft, setEditDraft] = useState<ProjectBeneficiaryLink | null>(null);
  const addFormRef = useRef<HTMLDivElement | null>(null);
  const editFormRef = useRef<HTMLDivElement | null>(null);

  const beneficiarySelectOptions = beneficiaryOptions.map((beneficiaryOption) => ({
    label: beneficiaryOption.label,
    value: String(beneficiaryOption.id),
  }));

  const [fetchedBeneficiaries, setFetchedBeneficiaries] = useState<
    Array<{ label: string; value: string }>
  >([]);

  useEffect(() => {
    let mounted = true;
    if (!beneficiaryOptions || beneficiaryOptions.length === 0) {
      beneficiaryService.getBeneficiaries()
        .then((list: any[]) => {
          if (!mounted) return;
          setFetchedBeneficiaries(
            list.map((beneficiary: any) => {
              const fullName = [beneficiary.first_name, beneficiary.middle_name, beneficiary.last_name]
                .filter(Boolean)
                .join(" ") || beneficiary.name || beneficiary.full_name || beneficiary.label || String(beneficiary.id);
              return { label: fullName, value: String(beneficiary.beneficiary_id || beneficiary.id) };
            }),
          );
        })
        .catch((fetchError) => {
          handleErrorResponse("Beneficiaries", "fetch", fetchError);
        });
    }
    return () => { mounted = false; };
  }, [beneficiaryOptions]);

  const existingBenefOptions = beneficiaries.map((beneficiary) => ({
    label: beneficiary.beneficiary_name || String(beneficiary.beneficiary_id || beneficiary.id || ""),
    value: String(beneficiary.beneficiary_id || beneficiary.id || ""),
  }));

  const sourcedOptions =
    beneficiaryOptions && beneficiaryOptions.length > 0
      ? beneficiarySelectOptions
      : fetchedBeneficiaries;

  const mergedBenefMap = new Map<string, { label: string; value: string }>();
  [...sourcedOptions, ...existingBenefOptions].forEach((benefOption) =>
    mergedBenefMap.set(String(benefOption.value), benefOption),
  );
  const mergedBeneficiaryOptions = Array.from(mergedBenefMap.values());

  const volunteerOptions = volunteers.map((volunteer) => ({
    label: volunteer.label,
    value: String(volunteer.id),
  }));

  const programOptions = programs
    .filter((p) => p.program_name && p.status !== "Closed")
    .map((p) => p.program_name);

  const handleConfirmAdd = () => {
    if (!addDraft?.beneficiary_id) return;
    onAdd(addDraft);
    setAddDraft(null);
  };

  const handleConfirmEdit = () => {
    if (editingIndex === null || !editDraft) return;
    onUpdate(editingIndex, editDraft);
    setEditingIndex(null);
    setEditDraft(null);
  };

  const handleDelete = async (index: number) => {
    const result = await showConfirmDialog("Delete Beneficiary?", "Are you sure you want to remove this beneficiary linkage?");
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

  const formProps = {
    mergedBeneficiaryOptions,
    beneficiaryOptions,
    fetchedBeneficiaries,
    mergedBenefMap,
    volunteerOptions,
    volunteers,
    programOptions,
    programs,
  };

  return (
    <div className="card p-6">
      <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
        <div>
          <h3 className="font-semibold">Beneficiary Linkage</h3>
          <p className="text-sm text-slate-500 mt-1">
            {beneficiaries.length} beneficiar{beneficiaries.length !== 1 ? "ies" : "y"} enrolled
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setAddDraft(emptyRow());
            setEditingIndex(null);
            setEditDraft(null);
          }}
          className="btn bg-blue-600 text-white"
        >
          <i className="mgc_add_circle_line me-3" /> Add Beneficiary
        </button>
      </div>

      {beneficiaries.length === 0 && !addDraft && (
        <div className="border border-dashed rounded p-6 text-center text-slate-500 mb-6">
          <i className="mgc_heart_line text-4xl block mb-2" />
          No beneficiaries enrolled yet
        </div>
      )}

      {beneficiaries.length > 0 && (
        <div className="overflow-x-auto mb-6">
          <table className="w-full divide-y divide-slate-200 dark:divide-slate-700 text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800">
              <tr>
                {["#", "Beneficiary", "Program / Activity", "Enrolment Date", "Assigned Worker", "Batch", "Status", ""].map((h) => (
                  <th
                    key={h}
                    className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
              {beneficiaries.map((beneficiary, index) => (
                <tr
                  key={beneficiary.id || index}
                  className="hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <td className="px-4 py-3 text-slate-500">{index + 1}</td>
                  <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-100">
                    {beneficiary.beneficiary_name || beneficiary.beneficiary_id || "—"}
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                    {beneficiary.program_activity || "—"}
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                    {beneficiary.enrollment_date || "—"}
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                    {beneficiary.assigned_worker || "—"}
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                    {beneficiary.batch_cohort || "—"}
                  </td>
                  <td className="px-4 py-3">
                    {beneficiary.status && (
                      <span
                        className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${statusColor(beneficiary.status)}`}
                      >
                        {beneficiary.status}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingIndex(index);
                          setEditDraft({ ...beneficiary });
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

      {editingIndex !== null && editDraft && (
        <div ref={editFormRef} className="mt-4">
          <BeneficiaryForm
            {...formProps}
            draft={editDraft}
            onChange={(patch) => setEditDraft((prev) => ({ ...prev!, ...patch }))}
            onConfirm={handleConfirmEdit}
            onCancel={() => { setEditingIndex(null); setEditDraft(null); }}
            label={`Edit Beneficiary #${editingIndex + 1}`}
            confirmLabel="Save Changes"
          />
        </div>
      )}

      {addDraft && (
        <div ref={addFormRef} className="mt-4">
          <BeneficiaryForm
            {...formProps}
            draft={addDraft}
            onChange={(patch) => setAddDraft((prev) => ({ ...prev!, ...patch }))}
            onConfirm={handleConfirmAdd}
            onCancel={() => setAddDraft(null)}
            label={`New Beneficiary #${beneficiaries.length + 1}`}
          />
        </div>
      )}
    </div>
  );
};

export default BeneficiaryTab;
