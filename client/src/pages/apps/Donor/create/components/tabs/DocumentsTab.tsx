import React from "react";
import { showErrorAlert } from "@/utils/swalAlert";
import { validateDocumentDraft } from "@/schemas/donorSchema";
import { Field, Input, Select, Textarea, SectionCard } from "../FormComponents";
import {
  ACCOUNT_TYPES,
  COMM_PREFS,
  DOCUMENT_TYPES,
  SCHEDULE_VII,
  STATUSES_GENERAL,
  YES_NO,
  emptyBankDraft,
  emptyDocumentDraft,
  hasBankDraftValue,
  isImageFile,
} from "../constants";
import type { Donation, Props } from "@/interface/donationInterface";

const DocumentsTab: React.FC<Props> = (props) => {
  const [remarksError, setRemarksError] = React.useState("");
  const {
    formData,
    setFormData,
    errors,
    isView,
    handleChange,
    handleNestedChange,
    mergeOpts,
    selectedStateId,
    handleStateSelect,
    states,
    handleCitySelect,
    cities,
    bankDraft,
    setBankDraft,
    editingBankIndex,
    setEditingBankIndex,
    documentDraft,
    setDocumentDraft,
    editingDocumentIndex,
    setEditingDocumentIndex,
  } = props;

  const render = () => {
    const docs = formData.documents || [];

    const validateRemarks = (val: string) => {
      if (!val || val.trim() === "") return val ? "Remarks cannot be only spaces" : "";
      if (!/[a-zA-Z0-9]/.test(val)) return "Remarks must contain at least one letter or digit";
      return "";
    };

    const updateDocumentDraft = (
      e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
    ) => {
      const { name, value } = e.target;
      if (name === "remarks") setRemarksError(validateRemarks(value));
      setDocumentDraft((prev: any) => ({ ...prev, [name]: value }));
    };

    const handleDocumentFileUpload = (file: File) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const base64String = e.target?.result as string;
        setDocumentDraft((prev: any) => ({
          ...prev,
          file_url: base64String,
          file_name: file.name,
        }));
      };
      reader.readAsDataURL(file);
    };

    const saveDocument = () => {
      const { valid, errors: draftErrors } = validateDocumentDraft(documentDraft);
      if (!valid) {
        const firstMsg = Object.values(draftErrors)[0] || "Please fill all required fields correctly.";
        showErrorAlert("Documents", firstMsg);
        return;
      }

      const nextDocument = { ...emptyDocumentDraft(), ...documentDraft };
      const nextDocuments =
        editingDocumentIndex === null
          ? [...docs, nextDocument]
          : docs.map((doc: any, index: number) =>
              index === editingDocumentIndex ? nextDocument : doc,
            );

      setFormData((prev: any) => ({
        ...prev,
        documents: nextDocuments,
      }));
      setDocumentDraft(emptyDocumentDraft());
      setEditingDocumentIndex(null);
    };

    const editDocument = (index: number) => {
      setDocumentDraft({ ...emptyDocumentDraft(), ...docs[index] });
      setEditingDocumentIndex(index);
    };

    const deleteDocument = (index: number) => {
      setFormData((prev: any) => ({
        ...prev,
        documents: (prev.documents || []).filter(
          (_: any, i: number) => i !== index,
        ),
      }));

      if (editingDocumentIndex === index) {
        setDocumentDraft(emptyDocumentDraft());
        setEditingDocumentIndex(null);
      }
    };

    // Add these above the component
    const openFileInNewTab = (filePath: string, fileName: string) => {
      try {
        if (!filePath) return;
        if (filePath.startsWith("data:")) {
          if (/^data:image\//i.test(filePath)) {
            const newWindow = window.open("", "_blank");
            if (newWindow) {
              newWindow.document.write(`
            <!DOCTYPE html><html>
              <head><title>${fileName || "Image"}</title>
              <style>body{margin:0;padding:20px;background:#1a1a1a;display:flex;justify-content:center;align-items:center;min-height:100vh;}
              img{max-width:100%;max-height:100vh;object-fit:contain;}</style>
              </head>
              <body><img src="${filePath}" alt="${fileName}" /></body>
            </html>`);
              newWindow.document.close();
            } else {
              downloadFile(filePath, fileName);
            }
          } else if (/^data:application\/pdf/i.test(filePath)) {
            const newWindow = window.open("", "_blank");
            if (newWindow) {
              newWindow.document.write(`
            <!DOCTYPE html><html>
              <head><title>${fileName || "PDF"}</title>
              <style>body,html{margin:0;padding:0;height:100%;}iframe{width:100%;height:100%;border:none;}</style>
              </head>
              <body><iframe src="${filePath}" type="application/pdf"></iframe></body>
            </html>`);
              newWindow.document.close();
            } else {
              downloadFile(filePath, fileName);
            }
          } else {
            downloadFile(filePath, fileName);
          }
        } else {
          window.open(filePath, "_blank");
        }
      } catch (err) {
        downloadFile(filePath, fileName);
      }
    };

    const downloadFile = (dataUrl: string, fileName: string) => {
      const link = document.createElement("a");
      link.href = dataUrl;
      link.download = fileName || "document";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    };

    return (
      <SectionCard title="Documents Verification Checklist">
        {!isView && (
          <div className="grid md:grid-cols-5 gap-4 mb-6">
            <Field label="Document Type" required>
              <Select
                name="document_type"
                value={documentDraft.document_type}
                onChange={updateDocumentDraft}
                options={DOCUMENT_TYPES}
                disabled={isView}
              />
            </Field>
            <Field label="Upload Document" required>
              <label className="form-input w-full text-sm cursor-pointer flex items-center justify-between gap-2">
                <span className="truncate">
                  {documentDraft.file_name || "Choose file..."}
                </span>
                <i className="mgc_upload_cloud_line text-base text-primary" />
                <input
                  type="file"
                  onChange={(e) => {
                    if (e.target.files?.length) {
                      handleDocumentFileUpload(e.target.files[0]);
                    }
                  }}
                  accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                  className="hidden"
                />
              </label>
            </Field>
            <Field label="Upload Date">
              <Input
                name="upload_date"
                type="date"
                value={documentDraft.upload_date}
                onChange={updateDocumentDraft}
                disabled={isView}
              />
            </Field>
            <Field label="Remarks" error={remarksError}>
              <Input
                name="remarks"
                value={documentDraft.remarks}
                onChange={updateDocumentDraft}
                onBlur={(e) => setRemarksError(validateRemarks(e.target.value))}
                placeholder="Compliance verified"
                disabled={isView}
              />
            </Field>
            <div className="mb-4 flex items-end gap-2">
              <button
                type="button"
                onClick={saveDocument}
                disabled={!!remarksError}
                className="btn bg-primary text-white text-sm font-medium disabled:opacity-50"
              >
                {editingDocumentIndex === null
                  ? "Save Document"
                  : "Update Document"}
              </button>
              {editingDocumentIndex !== null && (
                <button
                  type="button"
                  onClick={() => {
                    setDocumentDraft(emptyDocumentDraft());
                    setEditingDocumentIndex(null);
                  }}
                  className="btn border border-gray-300 text-gray-700 text-sm"
                >
                  Cancel
                </button>
              )}
            </div>
            {documentDraft.file_url && (
              <div className="md:col-span-5 flex items-center gap-3 rounded border border-gray-200 dark:border-gray-700 p-3">
                {isImageFile(
                  documentDraft.file_name,
                  documentDraft.file_url,
                ) ? (
                  <img
                    src={documentDraft.file_url}
                    alt={documentDraft.file_name || "Document preview"}
                    className="h-16 w-16 object-cover rounded border border-gray-200"
                  />
                ) : (
                  <div className="h-16 w-16 rounded border border-gray-200 flex items-center justify-center text-primary bg-primary/5">
                    <i className="mgc_file_line text-2xl" />
                  </div>
                )}
                <div>
                  <p className="text-sm font-semibold text-gray-700 dark:text-gray-200">
                    {documentDraft.file_name}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      openFileInNewTab(
                        documentDraft.file_url,
                        documentDraft.file_name,
                      )
                    }
                    className="text-primary hover:underline text-xs font-medium"
                  >
                    View file
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-sm divide-y divide-gray-200 dark:divide-gray-700">
            <thead>
              <tr>
                {[
                  "Document Type",
                  "Preview",
                  "File Name",
                  "Upload Date",
                  "Remarks",
                  "Action",
                ].map((h) => (
                  <th
                    key={h}
                    className="px-3 py-2 text-left font-semibold text-gray-500"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {docs.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-6 text-center text-gray-400 italic"
                  >
                    No documents uploaded yet
                  </td>
                </tr>
              ) : (
                docs.map((row: any, i: number) => (
                  <tr key={i}>
                    <td className="p-2 font-medium text-gray-700 dark:text-gray-200">
                      {row.document_type || "-"}
                    </td>
                    <td className="p-2">
                      {row.file_url ? (
                        isImageFile(row.file_name, row.file_url) ? (
                          <img
                            src={row.file_url}
                            alt={row.file_name || "Document preview"}
                            className="h-12 w-12 object-cover rounded border border-gray-200"
                          />
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              openFileInNewTab(row.file_url, row.file_name)
                            }
                            className="h-12 w-12 rounded border border-gray-200 flex items-center justify-center text-primary bg-primary/5"
                          >
                            <i className="mgc_file_line text-xl" />
                          </button>
                        )
                      ) : (
                        "-"
                      )}
                    </td>
                    <td className="p-2">
                      {row.file_url ? (
                        <button
                          type="button"
                          onClick={() =>
                            openFileInNewTab(row.file_url, row.file_name)
                          }
                          className="text-primary hover:underline font-medium"
                        >
                          {row.file_name || "View file"}
                        </button>
                      ) : (
                        row.file_name || "-"
                      )}
                    </td>
                    <td className="p-2">{row.upload_date || "-"}</td>
                    <td className="p-2">{row.remarks || "-"}</td>
                    <td className="p-2">
                      {!isView && (
                        <div className="flex items-center justify-center gap-3">
                          <button
                            type="button"
                            onClick={() => editDocument(i)}
                            className="text-primary hover:text-primary-700"
                            title="Edit document"
                          >
                            <i className="mgc_edit_line text-base" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteDocument(i)}
                            className="text-red-500 hover:text-red-700"
                            title="Delete document"
                          >
                            <i className="mgc_delete_line text-lg" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </SectionCard>
    );
  };

  return render();
};

export default DocumentsTab;
