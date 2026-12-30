import React, { useState, useEffect, useRef } from "react";
import { PhotoUploaderProps } from "@/interface/beneficiaryInterface";
import { showErrorAlert } from "@/utils/swalAlert";

const PhotoUploader: React.FC<PhotoUploaderProps> = ({
  onPhotoChange,
  currentPhoto,
  preview,
}) => {
  const [previewUrl, setPreviewUrl] = useState<string | null>(
    preview || currentPhoto || null,
  );
  const [isDragOver, setIsDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setPreviewUrl(preview || currentPhoto || null);
  }, [preview, currentPhoto]);

  const ALLOWED_FORMATS = ["image/jpeg", "image/png"];
  const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2 MB

  const validateFile = (file: File): boolean => {
    if (!ALLOWED_FORMATS.includes(file.type)) {
      showErrorAlert("Invalid Format", "Only JPG and PNG formats are allowed");
      return false;
    }

    if (file.size > MAX_FILE_SIZE) {
      showErrorAlert(
        "File Too Large",
        `Maximum file size is 2 MB. Your file is ${(file.size / 1024 / 1024).toFixed(2)} MB`,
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
      setPreviewUrl(base64);
      onPhotoChange(base64);
    } catch (error) {
      showErrorAlert("Upload Error", "Failed to upload photo. Please try again.");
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
    setPreviewUrl(null);
    onPhotoChange("");
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  return (
    <div>
      <label className="block text-sm font-medium mb-2">Photo</label>

      {previewUrl ? (
        <div className="mb-4 space-y-3">
          <div className="relative inline-block">
            <img
              src={previewUrl}
              alt="Photo preview"
              className="w-32 h-32 object-contain rounded-lg border border-gray-300 bg-gray-50"
            />
            <button
              onClick={handleRemove}
              className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 w-6 h-6 flex items-center justify-center text-xs"
              type="button"
            >
              ✕
            </button>
          </div>
          <p className="text-sm text-gray-600">Photo uploaded successfully</p>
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
            accept="image/jpeg,image/png"
            onChange={handleInputChange}
            className="hidden"
          />
          <div
            onClick={() => inputRef.current?.click()}
            className="cursor-pointer"
          >
            <div className="text-3xl mb-2">📷</div>
            <p className="font-medium text-gray-700">
              Click to upload or drag photo
            </p>
            <p className="text-sm text-gray-500 mt-1">JPG or PNG (Max 2 MB)</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default PhotoUploader;
