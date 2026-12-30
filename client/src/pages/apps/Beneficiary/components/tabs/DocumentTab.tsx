import React, { useState, useEffect } from "react";
import { Document, DocumentTabProps } from "@/interface/beneficiaryInterface";
import {
  dropdownService,
  DropdownOption,
} from "../../services/dropdownService";
import DocumentFileUploader from "../FileUploader/DocumentFileUploader";
import {
  getFirstValidationMessage,
  validateDocumentForm,
} from "../../validation";
import { showWarningAlert } from "@/utils/swalAlert";

const downloadFile = (dataUrl: string, fileName: string) => {
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = fileName || "document";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

const openFileInNewTab = (filePath: string, fileName: string) => {
  if (!filePath) return;
  try {
    if (filePath.startsWith("data:")) {
      // Convert base64 data URI to Blob, then create object URL
      const commaIdx = filePath.indexOf(",");
      const meta = filePath.substring(0, commaIdx);
      const base64str = filePath.substring(commaIdx + 1);
      const mimeMatch = meta.match(/data:([^;]+)/);
      const mime = mimeMatch ? mimeMatch[1] : "application/octet-stream";
      // decode base64 in chunks to avoid call stack overflow on large files
      const binStr = atob(base64str);
      const bytes = new Uint8Array(binStr.length);
      for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);
      const blob = new Blob([bytes], { type: mime });
      const blobUrl = URL.createObjectURL(blob);
      const win = window.open(blobUrl, "_blank");
      // revoke after enough time to load
      setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
      if (!win) {
        // popup blocked - fallback download
        downloadFile(filePath, fileName);
      }
    } else {
      window.open(filePath, "_blank");
    }
  } catch {
    downloadFile(filePath, fileName);
  }
};

const isImageFile = (fileName?: string, fileUrl?: string) => {
  if (fileUrl && /^data:image\//i.test(fileUrl)) return true;
  if (fileName) return /\.(jpg|jpeg|png|gif|webp)$/i.test(fileName);
  return false;
};

const DocumentTab: React.FC<DocumentTabProps> = ({
  documents,
  onAddDocument,
  onUpdateDocument,
  onDeleteDocument,
}) => {
  const [formData, setFormData] = useState<Document>({
    document_type: null,
    document_number: "",
    file_name: "",
    file_path: "",
    file_type: "",
    file_size: null,
  });
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [documentTypes, setDocumentTypes] = useState<DropdownOption[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    loadDropdowns();
  }, []);

  const loadDropdowns = async () => {
    try {
      const typesList =
        await dropdownService.getDropdownsByCategory("Document Type");
      setDocumentTypes(typesList || []);
    } catch (error) {
      console.error("Error loading document types:", error);
      setDocumentTypes([]);
    }
  };

  const [fileUploaderKey, setFileUploaderKey] = useState(0);

  const resetForm = () => {
    setFormData({
      document_type: null,
      document_number: "",
      file_name: "",
      file_path: "",
      file_type: "",
      file_size: null,
    });
    setFileUploaderKey(k => k + 1);
    setEditingIndex(null);
    setErrors({});
  };

  const handleAddOrUpdate = () => {
    const validation = validateDocumentForm(formData);
    if (!validation.isValid) {
      setErrors(validation.errors);
      showWarningAlert(
        "Validation Required",
        getFirstValidationMessage(validation.errors),
      );
      return;
    }

    if (editingIndex !== null) {
      onUpdateDocument(editingIndex, formData);
    } else {
      onAddDocument(formData);
    }
    resetForm();
  };

  const handleEdit = (index: number) => {
    setFormData(documents[index]);
    setEditingIndex(index);
    setErrors({});
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
        <h3 className="font-semibold mb-4">
          {editingIndex !== null ? "Edit Document" : "Add Document"}
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium mb-1">
              Document Type <span className="text-red-500 ms-1">*</span>
            </label>
            <select
              className={`form-input w-full ${errors.document_type ? "border-red-500" : ""}`}
              value={formData.document_type || ""}
              onChange={(e) => {
                setFormData({ ...formData, document_type: Number(e.target.value) || null });
                setErrors((prev) => ({ ...prev, document_type: "" }));
              }}
            >
              <option value="" disabled>Select Document Type</option>
              {documentTypes.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.label}
                </option>
              ))}
            </select>
            {errors.document_type && (
              <p className="text-red-500 text-sm mt-1">{errors.document_type}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Document Number <span className="text-red-500 ms-1">*</span>
            </label>
            <input
              type="text"
              className={`form-input w-full ${errors.document_number ? "border-red-500" : ""}`}
              value={formData.document_number || ""}
              onChange={(e) => {
                setFormData({ ...formData, document_number: e.target.value });
                setErrors((prev) => ({ ...prev, document_number: "" }));
              }}
            />
            {errors.document_number && (
              <p className="text-red-500 text-sm mt-1">{errors.document_number}</p>
            )}
          </div>
        </div>

        <div className="mb-4">
          <DocumentFileUploader
            key={fileUploaderKey}
            currentFile={formData.file_path || undefined}
            currentFileName={formData.file_name || undefined}
            onFileChange={(base64, fileName, fileType, fileSize) => {
              setFormData({ ...formData, file_path: base64, file_name: fileName, file_type: fileType, file_size: fileSize });
              setErrors((prev) => ({ ...prev, file_path: "", file_size: "" }));
            }}
          />
          {errors.file_path && (
            <p className="text-red-500 text-sm mt-1">{errors.file_path}</p>
          )}
          {errors.file_size && (
            <p className="text-red-500 text-sm mt-1">{errors.file_size}</p>
          )}
        </div>

        <div className="flex gap-3">
          <button
            onClick={handleAddOrUpdate}
            className="btn bg-blue-600 text-white"
          >
            <i className="mgc_add_line me-2"></i>
            {editingIndex !== null ? "Update Document" : "Add Document"}
          </button>
          {editingIndex !== null && (
            <button onClick={resetForm} className="btn bg-gray-400 text-white">
              Cancel
            </button>
          )}
        </div>
      </div>

      <div>
        <h3 className="font-semibold mb-4">Documents ({documents.length})</h3>
        {documents.length === 0 ? (
          <p className="text-gray-500 text-center py-4">
            No documents added yet
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full table-auto">
              <thead className="bg-transparent border-b border-gray-200 dark:border-gray-700">
                <tr>
                  <th className="p-3 text-left">Document Type</th>
                  <th className="p-3 text-left">Document Number</th>
                  <th className="p-3 text-left">File</th>
                  <th className="p-3 text-center">Action</th>
                </tr>
              </thead>
              <tbody>
                {documents.map((doc, idx) => (
                  <tr key={idx} className="border-b">
                    <td className="p-3">
                      {documentTypes.find(
                        (type) => String(type.id) === String(doc.document_type),
                      )?.label ||
                        String(doc.document_type) ||
                        "-"}
                    </td>
                    <td className="p-3">{doc.document_number || "-"}</td>
                    <td className="p-3">
                      {doc.file_path ? (
                        <div className="flex items-center gap-2">
                          {isImageFile(doc.file_name, doc.file_path) ? (
                            <img
                              src={doc.file_path}
                              alt={doc.file_name || "preview"}
                              className="h-10 w-10 object-cover rounded border border-gray-200 cursor-pointer"
                              onClick={() => openFileInNewTab(doc.file_path || "", doc.file_name || "")}
                            />
                          ) : (
                            <button
                              type="button"
                              onClick={() => openFileInNewTab(doc.file_path || "", doc.file_name || "")}
                              className="h-10 w-10 rounded border border-gray-200 flex items-center justify-center text-primary bg-primary/5"
                            >
                              <i className="mgc_file_line text-lg" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openFileInNewTab(doc.file_path || "", doc.file_name || "")}
                            className="text-primary hover:underline text-sm font-medium"
                          >
                            {doc.file_name || "View File"}
                          </button>
                        </div>
                      ) : (
                        "-"
                      )}
                    </td>
                    <td className="p-3 text-center">
                      <button
                        onClick={() => handleEdit(idx)}
                        className="text-blue-500 hover:text-blue-700 me-3"
                        title="Edit"
                      >
                        <i className="mgc_edit_line"></i>
                      </button>
                      <button
                        onClick={async () => {
                          const { showConfirmDialog } = await import("@/utils/swalAlert");
                          const result = await showConfirmDialog(
                            "Delete Document?",
                            "Are you sure you want to delete this document?",
                          );
                          if (result.isConfirmed) onDeleteDocument(idx);
                        }}
                        className="text-red-500 hover:text-red-700"
                        title="Delete"
                      >
                        <i className="mgc_delete_line"></i>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default DocumentTab;
