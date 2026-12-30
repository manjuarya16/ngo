import { useEffect, useRef, useState } from "react";
import type {
  ProjectProgram,
  ProjectDropdownItem,
} from "@/interface/projectManagementInterface";
import { AddRowButton, DeleteIconButton } from "../shared/ProjectFormComponents";
import { showConfirmDialog } from "@/utils/swalAlert";

interface ProgramsTabProps {
  programs: ProjectProgram[];
  volunteers: ProjectDropdownItem[];
  onAddProgram: (program: ProjectProgram) => void;
  onUpdateProgram: (index: number, program: ProjectProgram) => void;
  onDeleteProgram: (index: number) => void;
}

const STATUS_OPTIONS = ["Open", "Near full", "Full - waitlist", "Closed"] as const;

const statusBadge = (s?: string) => {
  if (s === "Open") return "bg-success/15 text-success";
  if (s === "Near full") return "bg-warning/15 text-warning";
  if (s === "Full - waitlist") return "bg-danger/15 text-danger";
  if (s === "Closed") return "bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-300";
  return "bg-success/15 text-success";
};

const emptyProgram = (): ProjectProgram => ({
  program_name: "",
  status: "Open",
  lead: "",
  start_date: "",
  end_date: "",
  capacity: "",
  location: "",
  eligibility: "",
  description: "",
});

const PROGRAM_NAME_REGEX = /^[a-zA-Z][a-zA-Z\s&'()/-]*$/;

const validateProgramName = (name: string): string | null => {
  if (!name || !name.trim()) return "Program Name is required";
  if (!PROGRAM_NAME_REGEX.test(name.trim())) return "Program Name must start with a letter and contain letters only, no numbers";
  return null;
};

const validateDates = (start?: string, end?: string): string | null => {
  if (!start) return null;
  if (end && end < start) return "End date cannot be before start date";
  return null;
};

const validateCapacity = (val?: string | number): string | null => {
  if (val === undefined || val === "") return null;
  const n = Number(val);
  if (isNaN(n)) return "Capacity must be a number";
  if (n < 0) return "Capacity cannot be negative";
  return null;
};

interface ProgramFormProps {
  draft: ProjectProgram;
  volunteerOptions: { label: string; value: string }[];
  onChange: (patch: Partial<ProjectProgram>) => void;
  onConfirm: () => void;
  onCancel: () => void;
  label: string;
}

const ProgramForm = ({ draft, volunteerOptions, onChange, onConfirm, onCancel, label }: ProgramFormProps) => {
  const [nameError, setNameError] = useState<string | null>(null);
  const [capacityError, setCapacityError] = useState<string | null>(null);
  const dateError = validateDates(draft.start_date, draft.end_date);
  return (
    <div className="border rounded-lg p-4 dark:border-gray-700 bg-slate-50 dark:bg-slate-800/40">
      <div className="flex justify-between items-center mb-4">
        <h4 className="text-sm font-semibold text-slate-600 dark:text-slate-300">{label}</h4>
        <button type="button" onClick={onCancel} className="text-danger hover:opacity-80">
          <i className="mgc_close_line text-lg" />
        </button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="md:col-span-2">
          <label className="block text-xs font-medium mb-1">Program Name <span className="text-danger">*</span></label>
          <input
            className={`form-input w-full${nameError ? " border-red-500" : ""}`}
            placeholder="e.g. Sewing & craft training"
            value={draft.program_name}
            onChange={(e) => {
              onChange({ program_name: e.target.value });
              setNameError(validateProgramName(e.target.value));
            }}
            onBlur={(e) => setNameError(validateProgramName(e.target.value))}
          />
          {nameError && <p className="text-red-500 text-xs mt-1">{nameError}</p>}
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Status</label>
          <select
            className="form-select w-full"
            value={draft.status || "Open"}
            onChange={(e) => onChange({ status: e.target.value as ProjectProgram["status"] })}
          >
            {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Lead / Trainer</label>
          <select
            className="form-select w-full"
            value={draft.lead || ""}
            onChange={(e) => onChange({ lead: e.target.value })}
          >
            <option value="">Select lead</option>
            {volunteerOptions.map((v) => (
              <option key={v.value} value={v.label}>{v.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Start Date <span className="text-danger">*</span></label>
          <input
            type="date"
            className="form-input w-full"
            value={draft.start_date || ""}
            onChange={(e) => onChange({ start_date: e.target.value })}
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">End Date</label>
          <input
            type="date"
            className={`form-input w-full${dateError ? " border-red-500" : ""}`}
            value={draft.end_date || ""}
            min={draft.start_date || undefined}
            onChange={(e) => onChange({ end_date: e.target.value })}
          />
          {dateError && <p className="text-red-500 text-xs mt-1">{dateError}</p>}
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Capacity</label>
          <input
            type="number"
            min="0"
            className={`form-input w-full${capacityError ? " border-red-500" : ""}`}
            placeholder="e.g. 50"
            value={draft.capacity ?? ""}
            onChange={(e) => {
              const raw = e.target.value ?? "";
              const cleaned = raw.replace(/[^0-9]/g, "");
              onChange({ capacity: cleaned === "" ? "" : cleaned });
              setCapacityError(validateCapacity(cleaned));
            }}
          />
          {capacityError && <p className="text-red-500 text-xs mt-1">{capacityError}</p>}
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Village(s) / Location</label>
          <input
            className="form-input w-full"
            placeholder="e.g. Dindori, Surgana or All"
            value={draft.location || ""}
            onChange={(e) => onChange({ location: e.target.value })}
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Eligibility Criteria</label>
          <input
            className="form-input w-full"
            placeholder="e.g. Women 18–45, income < ₹1.5L/yr"
            value={draft.eligibility || ""}
            onChange={(e) => onChange({ eligibility: e.target.value })}
          />
        </div>
        <div className="md:col-span-3">
          <label className="block text-xs font-medium mb-1">Description / Notes</label>
          <textarea
            className="form-input w-full"
            rows={2}
            placeholder="What does this program involve? Any prerequisites?"
            value={draft.description || ""}
            onChange={(e) => onChange({ description: e.target.value })}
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
          disabled={!draft.program_name || !!validateProgramName(draft.program_name) || !draft.start_date || !!dateError || !!capacityError}
          className="btn bg-primary/20 text-primary hover:bg-primary hover:text-white text-sm disabled:opacity-40"
        >
          <i className="mgc_check_line me-2" />
          Save Program
        </button>
      </div>
    </div>
  );
};

const ProgramsTab = ({
  programs,
  volunteers,
  onAddProgram,
  onUpdateProgram,
  onDeleteProgram,
}: ProgramsTabProps) => {
  const [addDraft, setAddDraft] = useState<ProjectProgram | null>(null);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editDraft, setEditDraft] = useState<ProjectProgram | null>(null);

  const seen = new Set<string>();
  const volunteerOptions = volunteers
    .map((v) => ({ label: v.label, value: String(v.value || v.id) }))
    .filter((v) => {
      if (seen.has(v.value)) return false;
      seen.add(v.value);
      return true;
    });

  const handleConfirmAdd = () => {
    if (!addDraft?.program_name || !!validateProgramName(addDraft.program_name) || !addDraft.start_date || !!validateDates(addDraft.start_date, addDraft.end_date)) return;
    onAddProgram(addDraft);
    setAddDraft(null);
  };

  const handleConfirmEdit = () => {
    if (editingIndex === null || !editDraft || !!validateProgramName(editDraft.program_name) || !editDraft.start_date || !!validateDates(editDraft.start_date, editDraft.end_date)) return;
    onUpdateProgram(editingIndex, editDraft);
    setEditingIndex(null);
    setEditDraft(null);
  };

  const addFormRef = useRef<HTMLDivElement | null>(null);
  const editFormRef = useRef<HTMLDivElement | null>(null);

  const handleDelete = async (index: number) => {
    const result = await showConfirmDialog("Delete Program?", "Are you sure you want to remove this program?");
    if (result.isConfirmed) onDeleteProgram(index);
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
    <div className="card p-6">
      <div className="flex flex-wrap justify-between items-center gap-3 mb-2">
        <div>
          <h3 className="font-semibold text-slate-900 dark:text-white">Programs</h3>
          <p className="text-sm text-slate-500 mt-1">
            {programs.length} program{programs.length !== 1 ? "s" : ""} defined
          </p>
        </div>
          <button
            type="button"
            onClick={() => {
              setAddDraft(emptyProgram());
              setEditingIndex(null);
              setEditDraft(null);
            }}
            className="btn bg-blue-600 text-white"
          >
            <i className="mgc_add_circle_line me-3" /> Add Program
          </button>
      </div>

      <p className="text-xs text-slate-400 mb-6">
        Programs are the specific activities this project delivers to beneficiaries. Create them here — they'll appear in the "Program / Activity" dropdown on the Beneficiary Linkage tab.
      </p>

      <div className="space-y-4">
        {programs.length === 0 && !addDraft && (
          <div className="border border-dashed rounded p-6 text-center text-slate-500 dark:border-slate-700">
            <i className="mgc_list_check_3_line text-4xl block mb-2" />
            No programs defined yet
          </div>
        )}

        {programs.map((program, index) => (
          <div
            key={program.program_id || program.id || index}
            className="border rounded-lg p-4 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            <div className="flex flex-wrap justify-between items-start gap-3 mb-2">
              <div>
                <h4 className="font-semibold text-slate-800 dark:text-slate-100">
                  {program.program_name || "Untitled program"}
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  {program.lead ? `Lead: ${program.lead}` : "No lead assigned"}
                  {program.start_date ? ` · Runs: ${program.start_date}${program.end_date ? ` – ${program.end_date}` : " – ongoing"}` : ""}
                  {program.location ? ` · ${program.location}` : ""}
                </p>
              </div>
              <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${statusBadge(program.status)}`}>
                {program.status || "Open"}
              </span>
            </div>

            <div className="flex flex-wrap gap-2 mt-2 text-xs text-slate-500">
              {program.capacity !== undefined && program.capacity !== "" && (
                <span className="bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
                  Capacity: {program.capacity}
                </span>
              )}
              {program.eligibility && (
                <span className="bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
                  Eligibility: {program.eligibility}
                </span>
              )}
              {program.description && (
                <span className="bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
                  {program.description}
                </span>
              )}
            </div>

            <div className="flex justify-end gap-1 mt-3">
              <button
                type="button"
                onClick={() => { setEditingIndex(index); setEditDraft({ ...program }); setAddDraft(null); }}
                className="w-8 h-8 flex items-center justify-center rounded hover:bg-primary/10 text-primary transition"
                title="Edit"
              >
                <i className="mgc_edit_line text-base" />
              </button>
              <DeleteIconButton onClick={() => handleDelete(index)} />
            </div>
          </div>
        ))}

        {editingIndex !== null && editDraft && (
          <div ref={editFormRef}>
            <ProgramForm
              draft={editDraft}
              volunteerOptions={volunteerOptions}
              onChange={(patch) => setEditDraft((prev) => ({ ...prev!, ...patch }))}
              onConfirm={handleConfirmEdit}
              onCancel={() => { setEditingIndex(null); setEditDraft(null); }}
              label={`Edit Program #${editingIndex + 1}`}
            />
          </div>
        )}

        {addDraft && (
          <div ref={addFormRef}>
            <ProgramForm
              draft={addDraft}
              volunteerOptions={volunteerOptions}
              onChange={(patch) => setAddDraft((prev) => ({ ...prev!, ...patch }))}
              onConfirm={handleConfirmAdd}
              onCancel={() => setAddDraft(null)}
              label={`New Program #${programs.length + 1}`}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default ProgramsTab;
