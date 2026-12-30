import React, { useRef, useState, useEffect } from "react";
import { DocumentFileUploaderProps } from "@/interface/beneficiaryInterface";
import { showErrorAlert } from "@/utils/swalAlert";

const DocumentFileUploader: React.FC<DocumentFileUploaderProps> = ({
  onFileChange,
  currentFile,
  currentFileName,
}) => {
  const [selectedFile, setSelectedFile] = useState<{
    name: string;
    type: string;
    size: number;
    previewUrl?: string;
  } | null>(null);

  const [isDragOver, setIsDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (currentFile || currentFileName) {
      setSelectedFile({
        name: currentFileName || "Attached Document",
        type: currentFile?.startsWith("data:image/")
          ? "image"
          : currentFile?.startsWith("data:application/pdf")
            ? "pdf"
            : "",
        size: 0,
        previewUrl: currentFile,
      });
    } else {
      setSelectedFile(null);
    }
  }, [currentFile, currentFileName]);

  const ALLOWED_EXTENSIONS = [".pdf", ".jpg", ".jpeg", ".png", ".webp", ".doc", ".docx"];
  const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

  const validateFile = (file: File): boolean => {
    const fileExtension = "." + file.name.split(".").pop()?.toLowerCase();

    if (!ALLOWED_EXTENSIONS.includes(fileExtension)) {
      showErrorAlert(
        "Invalid Format",
        "Only PDF, JPG, PNG, WEBP, and DOC formats are allowed.",
      );
      return false;
    }

    if (file.size > MAX_FILE_SIZE) {
      showErrorAlert(
        "File Too Large",
        `Maximum file size is 5 MB. Your file is ${(file.size / 1024 / 1024).toFixed(2)} MB`,
      );
      return false;
    }

    return true;
  };

  const convertToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const base64String = reader.result as string;
        resolve(base64String);
      };
      reader.onerror = () => {
        reject(reader.error);
      };
    });
  };

  const handleFileSelect = async (file: File) => {
    if (!validateFile(file)) return;

    try {
      const base64 = await convertToBase64(file);
      setSelectedFile({
        name: file.name,
        type: file.type,
        size: file.size,
        previewUrl: base64,
      });
      onFileChange(base64, file.name, file.type, file.size);
    } catch (error) {
      showErrorAlert("Upload Error", "Failed to upload document. Please try again.");
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
    if (e.target) {
      e.target.value = "";
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);

    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFileSelect(files[0]);
    }
  };

  const handleRemove = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setSelectedFile(null);
    onFileChange("", "", "", 0);
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  const isImage =
    selectedFile?.previewUrl?.startsWith("data:image/") ||
    /\.(jpg|jpeg|png|webp|gif)$/i.test(selectedFile?.name || "");

  const isPdf =
    selectedFile?.previewUrl?.startsWith("data:application/pdf") ||
    /\.pdf$/i.test(selectedFile?.name || "");

  return (
    <div className="space-y-3">
      <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200">
        Upload Document <span className="text-red-500 ms-0.5">*</span>
      </label>

      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx,application/pdf,image/jpeg,image/png,image/webp"
        onChange={handleInputChange}
        className="hidden"
      />

      {selectedFile ? (
        <div className="flex items-center gap-5 p-4 rounded-xl bg-white dark:bg-gray-800 border border-gray-200/80 dark:border-gray-700">
          <div className="relative group w-20 h-20 rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-1 flex items-center justify-center shrink-0 overflow-hidden shadow-sm">
            {isImage && selectedFile.previewUrl ? (
              <img
                src={selectedFile.previewUrl}
                alt="Document Preview"
                className="w-full h-full object-cover rounded-xl"
              />
            ) : (
              <div className="w-full h-full rounded-xl bg-primary/10 flex flex-col items-center justify-center text-primary">
                <i className={`${isPdf ? "mgc_pdf_line" : "mgc_file_line"} text-2xl`}></i>
                <span className="text-[10px] font-bold uppercase mt-0.5 tracking-wider">
                  {selectedFile.name.split(".").pop() || "DOC"}
                </span>
              </div>
            )}
          </div>

          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-gray-800 dark:text-gray-200 flex items-center gap-1.5">
              <i className="mgc_check_circle_fill text-green-500 text-base"></i>
              <span>Document Attached</span>
            </p>
            <p className="text-xs text-gray-600 dark:text-gray-300 font-medium truncate max-w-sm mt-0.5">
              {selectedFile.name}
            </p>
            {selectedFile.size > 0 && (
              <p className="text-[11px] text-gray-400 dark:text-gray-500">
                {(selectedFile.size / 1024).toFixed(1)} KB
              </p>
            )}
            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-primary bg-primary/10 hover:bg-primary/20 rounded-lg transition"
              >
                <i className="mgc_upload_2_line text-sm"></i>
                <span>Change Document</span>
              </button>
              <button
                type="button"
                onClick={handleRemove}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-100 dark:bg-red-900/20 dark:hover:bg-red-900/30 rounded-lg transition"
              >
                <i className="mgc_delete_2_line text-sm"></i>
                <span>Remove</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
          className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition flex flex-col items-center justify-center ${
            isDragOver
              ? "border-primary bg-primary/5"
              : "border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 hover:border-primary hover:bg-primary/5"
          }`}
        >
          <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center text-2xl mb-2">
            <i className="mgc_file_upload_line"></i>
          </div>
          <p className="text-sm font-semibold text-gray-700 dark:text-gray-200">
            Click to upload or drag & drop document
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            PDF, JPG, PNG, WEBP, DOC (Max 5 MB)
          </p>
        </div>
      )}
    </div>
  );
};

export default DocumentFileUploader;
