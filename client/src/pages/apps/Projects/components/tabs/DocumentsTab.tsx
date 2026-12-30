import { useState } from "react";
import type {
  DocumentsTabProps,
  ProjectDocument,
  DocumentFormProps,
} from "@/interface/projectManagementInterface";
import {
  Field,
  SelectField,
  TextAreaField,
  AddRowButton,
  DeleteIconButton,
} from "../shared/ProjectFormComponents";
import { showConfirmDialog } from "@/utils/swalAlert";

const documentTypeOptions = [
  { label: "Project Proposal", value: "Project Proposal" },
  { label: "MOU / Agreement", value: "MOU / Agreement" },
  { label: "Budget Sheet", value: "Budget Sheet" },
  { label: "Donor Report", value: "Donor Report" },
  { label: "M&E / Survey Data", value: "M&E / Survey Data" },
  { label: "Photos / Media", value: "Photos / Media" },
  { label: "Legal / Compliance", value: "Legal / Compliance" },
  { label: "Training Material", value: "Training Material" },
  { label: "Other", value: "Other" },
];

const docTypeColor = (type?: string) => {
  switch (type) {
    case "Project Proposal": return "bg-success/15 text-success";
    case "Budget Sheet": return "bg-info/15 text-info";
    case "Donor Report": return "bg-warning/15 text-warning";
    case "MOU / Agreement": return "bg-primary/15 text-primary";
    case "Legal / Compliance": return "bg-danger/15 text-danger";
    case "Photos / Media": return "bg-success/15 text-success";
    default: return "bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-300";
  }
};

const docIcon = (type?: string) => {
  if (!type) return "mgc_file_line";
  if (type.includes("Photo") || type.includes("Media")) return "mgc_photo_album_line";
  if (type.includes("Budget") || type.includes("Sheet")) return "mgc_file_chart_line";
  if (type.includes("Legal") || type.includes("MOU")) return "mgc_certificate_line";
  return "mgc_file_line";
};

const emptyDoc = (): ProjectDocument => ({});

/* ─── Document inline form ─── */
const DocumentForm = ({
  draft,
  index,
  onChange,
  onConfirm,
  onCancel,
  label,
  confirmLabel,
}: DocumentFormProps) => (
  <div className="border rounded-lg p-4 dark:border-gray-700 bg-slate-50 dark:bg-slate-800/40">
    <div className="flex justify-between items-center mb-4">
      <h4 className="font-medium text-sm">{label}</h4>
      <button type="button" onClick={onCancel} className="text-danger hover:opacity-80">
        <i className="mgc_close_line text-lg" />
      </button>
    </div>
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <SelectField
        label="Document Type"
        value={draft.document_type}
        options={documentTypeOptions}
        placeholder="Select type"
        required
        onChange={(value) => onChange({ document_type: value })}
      />
      <Field
        label="Document Title"
        value={draft.document_name}
        required
        placeholder="Descriptive name"
        onChange={(value) => onChange({ document_name: value })}
      />
      <Field
        label="Version"
        value={draft.version}
        placeholder="e.g. v1, v2 — final"
        onChange={(value) => onChange({ version: value })}
      />
      <div className="md:col-span-3">
        <label className="block text-sm font-medium mb-1">
          File <span className="text-danger ms-1">*</span>
        </label>
        <input
          type="file"
          className="form-input w-full"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file)
              onChange({ file_path: file.name, mime_type: file.type, file_size: file.size });
          }}
        />
      </div>
      <div className="md:col-span-3">
        <TextAreaField
          label="Notes"
          value={draft.remarks}
          placeholder="What is this document? Any important context?"
          onChange={(value) => onChange({ remarks: value })}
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
        disabled={!draft.document_type || !draft.document_name}
        className="btn bg-primary/20 text-sm font-medium text-primary hover:text-white hover:bg-primary disabled:opacity-40"
      >
        <i className="mgc_check_line me-2" />
        {confirmLabel || "Add Document"}
      </button>
    </div>
  </div>
);

/* ─── Main component ─── */
const DocumentsTab = ({ documents, onAdd, onUpdate, onDelete }: DocumentsTabProps) => {
  const [addDraft, setAddDraft] = useState<ProjectDocument | null>(null);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editDraft, setEditDraft] = useState<ProjectDocument | null>(null);

  // Only show saved docs in the listing (those with document_id or id)
  const savedDocs = documents.filter((d) => !d.is_deleted);

  const handleConfirmAdd = () => {
    if (!addDraft?.document_type || !addDraft?.document_name) return;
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
    const result = await showConfirmDialog("Delete Document?", "Are you sure you want to delete this document?");
    if (result.isConfirmed) onDelete(index);
  };

  return (
    <div className="card p-6">
      <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
        <div>
          <h3 className="font-semibold text-slate-900 dark:text-white">Project Documents</h3>
          <p className="text-sm text-slate-500 mt-1">
            {savedDocs.length} document{savedDocs.length !== 1 ? "s" : ""} uploaded
          </p>
        </div>
        <AddRowButton
          label="Add Document"
          onClick={() => {
            setAddDraft(emptyDoc());
            setEditingIndex(null);
          }}
        />
      </div>

      {/* Empty state */}
      {savedDocs.length === 0 && !addDraft && (
        <div className="border border-dashed rounded p-6 text-center text-slate-500 mb-6 dark:border-slate-700">
          <i className="mgc_file_line text-4xl block mb-2" />
          No documents uploaded yet
        </div>
      )}

      {/* Existing documents list */}
      {savedDocs.length > 0 && (
        <div className="overflow-x-auto border rounded-lg dark:border-slate-700 mb-6">
          <table className="w-full divide-y divide-slate-200 dark:divide-slate-700 text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800">
              <tr>
                {["#", "Document Name", "Document Type", "Version", "Uploaded At", "Actions"].map((h) => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-300">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
              {documents.map((doc, index) => {
                if (doc.is_deleted) return null;

                /* ── Editing row ── */
                if (editingIndex === index && editDraft) {
                  return (
                    <tr key={doc.document_id || doc.id || index}>
                      <td colSpan={6} className="p-4 bg-slate-50/50 dark:bg-slate-800/50">
                        <DocumentForm
                          draft={editDraft}
                          index={index}
                          onChange={(patch) => setEditDraft((prev) => ({ ...prev!, ...patch }))}
                          onConfirm={handleConfirmEdit}
                          onCancel={() => { setEditingIndex(null); setEditDraft(null); }}
                          label={`Edit: ${doc.document_name || `Document #${index + 1}`}`}
                          confirmLabel="Save Changes"
                        />
                      </td>
                    </tr>
                  );
                }

                /* ── List row ── */
                return (
                  <tr key={doc.document_id || doc.id || index} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition">
                    <td className="px-4 py-3 text-slate-500">{index + 1}</td>
                    <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-100">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded bg-slate-100 dark:bg-slate-700 flex items-center justify-center shrink-0">
                          <i className={`${docIcon(doc.document_type)} text-slate-500 text-xs`} />
                        </div>
                        <span>{doc.document_name || "Untitled document"}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {doc.document_type && (
                        <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${docTypeColor(doc.document_type)}`}>
                          {doc.document_type}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{doc.version || "—"}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{doc.uploaded_at || "—"}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingIndex(index);
                            setEditDraft({ ...doc });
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
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Add new document form */}
      {addDraft && (
        <DocumentForm
          draft={addDraft}
          index={-1}
          onChange={(patch) => setAddDraft((prev) => ({ ...prev!, ...patch }))}
          onConfirm={handleConfirmAdd}
          onCancel={() => setAddDraft(null)}
          label={`New Document #${savedDocs.length + 1}`}
        />
      )}
    </div>
  );
};

export default DocumentsTab;
