import { useRef, useState } from "react";
import type {
  ProjectDocument,
  DocumentsTabProps,
} from "@/interface/projectManagementInterface";
import { showErrorAlert, showConfirmDialog } from "@/utils/swalAlert";

const ACCEPT = "image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt";

const DOCUMENT_TYPES = [
  { label: "Agreement / MOU", value: "Agreement" },
  { label: "Photo / Image", value: "Photo" },
  { label: "Progress Report", value: "Progress Report" },
  { label: "Financial Report", value: "Financial Report" },
  { label: "Completion Certificate", value: "Completion Certificate" },
  { label: "Invoice / Receipt", value: "Invoice" },
  { label: "NOC / Approval Letter", value: "NOC" },
  { label: "Site Map / Layout", value: "Site Map" },
  { label: "Other", value: "Other" },
];

const isImage = (p?: string) => !!p && /^data:image\//i.test(p);
const isPdf = (p?: string) => !!p && /^data:application\/pdf/i.test(p);

const emptyForm = (): Partial<ProjectDocument> => ({
  document_name: "",
  document_type: "",
  remarks: "",
  file_path: "",
  mime_type: "",
  file_size: 0,
});

// ========================================================================
// FIXED: Proper viewer function for base64 images/PDFs
// ========================================================================
const openFileInNewTab = (
  filePath: string,
  fileName: string,
  mimeType?: string,
) => {
  try {
    if (!filePath) {
      showErrorAlert("Error", "File not found");
      return;
    }

    // Check if it's a base64 data URL
    if (filePath.startsWith("data:")) {
      // For images: Create a new window with proper HTML
      if (isImage(filePath)) {
        const newWindow = window.open("", "_blank");
        if (newWindow) {
          newWindow.document.write(`
            <!DOCTYPE html>
            <html>
              <head>
                <title>${fileName || "Image"}</title>
                <style>
                  body {
                    margin: 0;
                    padding: 20px;
                    background: #1a1a1a;
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    min-height: 100vh;
                  }
                  img {
                    max-width: 100%;
                    max-height: 100vh;
                    object-fit: contain;
                    box-shadow: 0 4px 6px rgba(0,0,0,0.3);
                  }
                </style>
              </head>
              <body>
                <img src="${filePath}" alt="${fileName || "Document"}" />
              </body>
            </html>
          `);
          newWindow.document.close();
        } else {
          // Popup blocked - fallback to download
          console.warn("Popup blocked, falling back to download");
          downloadFile(filePath, fileName);
        }
      }
      // For PDFs: Embed in iframe
      else if (isPdf(filePath)) {
        const newWindow = window.open("", "_blank");
        if (newWindow) {
          newWindow.document.write(`
            <!DOCTYPE html>
            <html>
              <head>
                <title>${fileName || "PDF Document"}</title>
                <style>
                  body, html {
                    margin: 0;
                    padding: 0;
                    height: 100%;
                    overflow: hidden;
                  }
                  iframe {
                    width: 100%;
                    height: 100%;
                    border: none;
                  }
                </style>
              </head>
              <body>
                <iframe src="${filePath}" type="application/pdf"></iframe>
              </body>
            </html>
          `);
          newWindow.document.close();
        } else {
          downloadFile(filePath, fileName);
        }
      }
      // For other files: Download
      else {
        downloadFile(filePath, fileName);
      }
    } else {
      // If it's a regular URL, open normally
      window.open(filePath, "_blank");
    }
  } catch (error) {
    console.error("Error opening file:", error);
    showErrorAlert("Error", "Failed to open file. Downloading instead...");
    downloadFile(filePath, fileName);
  }
};

// Helper function to download base64 files
const downloadFile = (dataUrl: string, fileName: string) => {
  try {
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = fileName || "document";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } catch (error) {
    console.error("Error downloading file:", error);
    showErrorAlert("Error", "Failed to download file");
  }
};

const DocumentsTab = ({
  documents,
  onAdd,
  onUpdate,
  onDelete,
}: DocumentsTabProps) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const editFileRef = useRef<HTMLInputElement | null>(null);
  const [form, setForm] = useState<Partial<ProjectDocument>>(emptyForm());
  const [editIndex, setEditIndex] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<ProjectDocument | null>(null);
  const [previewDoc, setPreviewDoc] = useState<ProjectDocument | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const visibleDocs = documents
    .map((doc, index) => ({ doc, index }))
    .filter(({ doc }) => !doc.is_deleted);

  const readFile = (file: File, cb: (result: string) => void) => {
    const reader = new FileReader();
    reader.onload = (e) => cb(e.target?.result as string);
    reader.readAsDataURL(file);
  };

  const handleAddFile = (file: File) =>
    readFile(file, (b64) =>
      setForm((prev) => ({
        ...prev,
        file_path: b64,
        mime_type: file.type,
        file_size: file.size,
        document_name: file.name,
      })),
    );

  const handleEditFile = (file: File) => {
    if (!editForm) return;
    readFile(file, (b64) =>
      setEditForm({
        ...editForm,
        file_path: b64,
        mime_type: file.type,
        file_size: file.size,
      }),
    );
  };

  const handleAddSubmit = () => {
    const nextErrors: Record<string, string> = {};
    if (!form.document_type) {
      nextErrors.document_type = "Document type is required";
    }
    if (!form.file_path) {
      nextErrors.file_path = "Please upload a file";
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    onAdd({
      ...emptyForm(),
      ...form,
      is_deleted: false,
      uploaded_at: new Date().toISOString(),
    } as ProjectDocument);
    setForm(emptyForm());
    if (fileRef.current) fileRef.current.value = "";
  };

  const openEdit = (index: number) => {
    setEditIndex(index);
    setEditForm({ ...documents[index] });
  };

  const saveEdit = () => {
    if (editIndex === null || !editForm) return;
    onUpdate(editIndex, editForm);
    setEditIndex(null);
    setEditForm(null);
  };

  const handleDelete = async (index: number) => {
    const result = await showConfirmDialog(
      "Delete Document?",
      "Are you sure you want to delete this document? This action cannot be undone.",
    );
    if (result.isConfirmed) onDelete(index);
  };

  return (
    <div className="space-y-6">
      {/* ── Add Form ── */}
      <div className="border rounded-lg p-4 dark:border-gray-700 bg-slate-50 dark:bg-slate-800/40">
        <h4 className="font-medium text-sm mb-4">Add New Document</h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium mb-1">
              Document Type <span className="text-red-500">*</span>
            </label>
            <select
              className={`form-select w-full text-sm${errors.document_type ? " border-red-500 focus:border-red-500" : ""}`}
              value={form.document_type || ""}
              onChange={(e) => {
                setForm({ ...form, document_type: e.target.value });
                setErrors((prev) => ({ ...prev, document_type: "" }));
              }}
            >
              <option value="">Select type</option>
              {DOCUMENT_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
            {errors.document_type && (
              <p className="text-red-500 text-xs mt-1">
                {errors.document_type}
              </p>
            )}
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Remarks (Optional)</label>
            <input
              className="form-input w-full text-sm"
              placeholder="Remark"
              value={form.remarks || ""}
              onChange={(e) => setForm({ ...form, remarks: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">
              Upload File <span className="text-red-500">*</span>
            </label>
            <input
              ref={fileRef}
              type="file"
              accept={ACCEPT}
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) {
                  handleAddFile(f);
                  setErrors((prev) => ({ ...prev, file_path: "" }));
                }
              }}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className={`btn bg-primary/10 text-primary text-sm hover:bg-primary hover:text-white w-full flex items-center justify-center gap-2${errors.file_path ? " border border-red-500" : ""}`}
            >
              <i className="mgc_upload_2_line" />
              {form.file_path ? "Change File" : "Select File"}
            </button>
            {errors.file_path && (
              <p className="text-red-500 text-xs mt-1">{errors.file_path}</p>
            )}
            {form.mime_type && (
              <p className="text-xs text-slate-400 mt-1 truncate">
                {form.mime_type} · {((form.file_size || 0) / 1024).toFixed(1)}{" "}
                KB
              </p>
            )}
          </div>
          {form.file_path && (
            <div className="flex items-center justify-center border rounded dark:border-gray-600 bg-white dark:bg-slate-800 p-2 min-h-[60px]">
              {isImage(form.file_path) ? (
                <img
                  src={form.file_path}
                  alt={form.document_name}
                  className="max-h-14 max-w-full rounded object-contain"
                />
              ) : (
                <span className="text-xs text-primary flex items-center gap-1">
                  <i
                    className={
                      isPdf(form.file_path)
                        ? "mgc_pdf_line text-2xl"
                        : "mgc_file_line text-2xl"
                    }
                  />
                  {form.document_name}
                </span>
              )}
            </div>
          )}
        </div>
        <div className="flex justify-end mt-4">
          <button
            type="button"
            onClick={handleAddSubmit}
            className="btn bg-success/20 text-success text-sm hover:bg-success hover:text-white flex items-center gap-2"
          >
            <i className="mgc_add_circle_line" /> Add Document
          </button>
        </div>
      </div>

      {/* ── Listing Table ── */}
      <div className="border dark:border-gray-700 rounded-lg">
        <div className="flex items-center justify-between px-5 py-4 border-b dark:border-gray-700">
          <div>
            <p className="font-medium text-sm">Documents</p>
            <p className="text-xs text-slate-500 mt-0.5">
              {visibleDocs.length} document(s)
            </p>
          </div>
        </div>

        {visibleDocs.length === 0 ? (
          <div className="py-10 text-center text-slate-400 text-sm">
            <i className="mgc_file_line text-3xl block mb-2" />
            No documents added yet
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full divide-y divide-gray-200 dark:divide-gray-700 text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800">
                <tr>
                  {["#", "Type", "File", "Remarks", "Actions"].map((h) => (
                    <th
                      key={h}
                      className="px-3 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 whitespace-nowrap"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {visibleDocs.map(({ doc, index }, i) => (
                  <tr
                    key={doc.document_id || doc.id || index}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  >
                    <td className="px-3 py-3 text-slate-400 text-xs">
                      {i + 1}
                    </td>
                    <td className="px-3 py-3 text-slate-500 whitespace-nowrap">
                      {doc.document_type || "—"}
                    </td>
                    <td className="px-3 py-3">
                      {doc.file_path ? (
                        isImage(doc.file_path) ? (
                          <img
                            src={doc.file_path}
                            alt={doc.document_name}
                            className="h-10 w-10 object-cover rounded border cursor-pointer hover:opacity-80 transition"
                            onClick={() =>
                              openFileInNewTab(
                                doc.file_path!,
                                doc.document_name || "image",
                                doc.mime_type,
                              )
                            }
                            title="Click to view full image"
                          />
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              if (isPdf(doc.file_path)) {
                                openFileInNewTab(
                                  doc.file_path!,
                                  doc.document_name || "document.pdf",
                                  doc.mime_type,
                                );
                              } else {
                                downloadFile(
                                  doc.file_path!,
                                  doc.document_name || "document",
                                );
                              }
                            }}
                            className="text-primary text-xs flex items-center gap-1 whitespace-nowrap hover:underline"
                          >
                            <i
                              className={
                                isPdf(doc.file_path)
                                  ? "mgc_pdf_line"
                                  : "mgc_file_line"
                              }
                            />
                            {isPdf(doc.file_path) ? "View PDF" : "Download"}
                          </button>
                        )
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-slate-500 max-w-[160px] truncate">
                      {doc.remarks || "—"}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEdit(index)}
                        className="text-primary me-2"
                        title="Edit"
                      >
                        <i className="mgc_edit_line text-lg" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(index)}
                        className="text-danger"
                        title="Remove"
                      >
                        <i className="mgc_delete_line text-lg" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Edit Modal ── */}
      {editIndex !== null && editForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="w-full max-w-lg rounded-lg bg-white dark:bg-slate-900 shadow-xl">
            <div className="flex items-center justify-between border-b dark:border-gray-700 p-4">
              <h3 className="font-semibold text-sm">Edit Document</h3>
              <button
                type="button"
                onClick={() => {
                  setEditIndex(null);
                  setEditForm(null);
                }}
                className="text-slate-400 hover:text-slate-600"
              >
                <i className="mgc_close_line text-xl" />
              </button>
            </div>
            <div className="p-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">
                    Document Type
                  </label>
                  <select
                    className="form-select w-full text-sm"
                    value={editForm.document_type || ""}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        document_type: e.target.value,
                      })
                    }
                  >
                    <option value="">Select type</option>
                    {DOCUMENT_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">
                    Remarks
                  </label>
                  <input
                    className="form-input w-full text-sm"
                    value={editForm.remarks || ""}
                    onChange={(e) =>
                      setEditForm({ ...editForm, remarks: e.target.value })
                    }
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  Replace File
                </label>
                <input
                  ref={editFileRef}
                  type="file"
                  accept={ACCEPT}
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleEditFile(f);
                  }}
                />
                <button
                  type="button"
                  onClick={() => editFileRef.current?.click()}
                  className="btn bg-primary/10 text-primary text-sm hover:bg-primary hover:text-white flex items-center gap-2"
                >
                  <i className="mgc_upload_2_line" />
                  {editForm.file_path ? "Change File" : "Upload File"}
                </button>
                {editForm.mime_type && (
                  <p className="text-xs text-slate-400 mt-1">
                    {editForm.mime_type} ·{" "}
                    {((editForm.file_size || 0) / 1024).toFixed(1)} KB
                  </p>
                )}
              </div>
              {editForm.file_path && (
                <div className="flex items-center justify-center border rounded dark:border-gray-600 bg-slate-50 dark:bg-slate-800 p-3 min-h-[80px]">
                  {isImage(editForm.file_path) ? (
                    <img
                      src={editForm.file_path}
                      alt={editForm.document_name}
                      className="max-h-20 max-w-full rounded object-contain cursor-pointer hover:opacity-80"
                      onClick={() =>
                        openFileInNewTab(
                          editForm.file_path!,
                          editForm.document_name || "image",
                          editForm.mime_type,
                        )
                      }
                      title="Click to view full image"
                    />
                  ) : (
                    <span className="text-xs text-primary flex items-center gap-1">
                      <i
                        className={
                          isPdf(editForm.file_path)
                            ? "mgc_pdf_line text-2xl"
                            : "mgc_file_line text-2xl"
                        }
                      />
                      {editForm.document_name}
                    </span>
                  )}
                </div>
              )}
            </div>
            <div className="flex justify-start gap-3 border-t dark:border-gray-700 p-4">
              <button
                type="button"
                onClick={() => {
                  setEditIndex(null);
                  setEditForm(null);
                }}
                className="btn bg-dark/10 text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={saveEdit}
                className="btn bg-primary text-white text-sm"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DocumentsTab;
