import React, { useRef, useState } from "react";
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
  } | null>(
    currentFileName ? { name: currentFileName, type: "", size: 0 } : null,
  );
  const [isDragOver, setIsDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const ALLOWED_FORMATS = ["application/pdf", "image/jpeg", "image/png"];
  const ALLOWED_EXTENSIONS = [".pdf", ".jpg", ".jpeg", ".png"];
  const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

  const validateFile = (file: File): boolean => {
    const fileExtension = "." + file.name.split(".").pop()?.toLowerCase();

    if (
      !ALLOWED_FORMATS.includes(file.type) &&
      !ALLOWED_EXTENSIONS.includes(fileExtension)
    ) {
      showErrorAlert(
        "Invalid Format",
        "Only PDF, JPG, and PNG formats are allowed",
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

  const handleRemove = () => {
    setSelectedFile(null);
    onFileChange("", "", "", 0);
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  const getFileIcon = () => {
    if (!selectedFile) return "📄";
    const type = selectedFile.type.toLowerCase();
    if (type.includes("pdf")) return "📕";
    if (type.includes("image")) return "🖼️";
    return "📄";
  };

  return (
    <div>
      <label className="block text-sm font-medium mb-2">Upload Document</label>

      {selectedFile ? (
        <div className="mb-4 space-y-3">
          <div className="flex items-center justify-between bg-gray-50 border border-gray-200 rounded-lg p-3">
            <div className="flex items-center space-x-3">
              <span className="text-2xl">{getFileIcon()}</span>
              <div>
                <p className="font-medium text-gray-700 truncate">
                  {selectedFile.name}
                </p>
                <p className="text-sm text-gray-500">
                  {(selectedFile.size / 1024).toFixed(2)} KB
                </p>
              </div>
            </div>
            <button
              onClick={handleRemove}
              className="text-red-500 hover:text-red-700"
              type="button"
            >
              ✕
            </button>
          </div>
        </div>
      ) : (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition ${
            isDragOver
              ? "border-blue-500 bg-blue-50"
              : "border-gray-300 bg-gray-50 hover:border-gray-400"
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
            onChange={handleInputChange}
            className="hidden"
          />
          <div
            onClick={() => inputRef.current?.click()}
            className="cursor-pointer"
          >
            <div className="text-3xl mb-2">📄</div>
            <p className="font-medium text-gray-700">Click to upload file</p>
            <p className="text-sm text-gray-500 mt-1">
              PDF, JPG, or PNG (Max 5 MB)
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default DocumentFileUploader;
