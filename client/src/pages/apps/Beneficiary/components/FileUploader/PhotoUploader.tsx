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
  const [imageError, setImageError] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const nextUrl = preview || currentPhoto || null;
    setPreviewUrl(nextUrl);
    setImageError(false);
  }, [preview, currentPhoto]);

  const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

  const validateFile = (file: File): boolean => {
    if (!file.type.startsWith("image/")) {
      showErrorAlert("Invalid Format", "Please select a valid image file (JPG, PNG, WEBP, GIF).");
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
      setImageError(false);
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
    setPreviewUrl(null);
    setImageError(false);
    onPhotoChange("");
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  return (
    <div className="space-y-3">
      <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200">
        Beneficiary Photo
      </label>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={handleInputChange}
        className="hidden"
      />

      {previewUrl && !imageError ? (
        <div className="flex items-center gap-5 p-4 rounded-xl bg-white dark:bg-gray-800 border border-gray-200/80 dark:border-gray-700">
          <div className="relative group w-24 h-24 rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-1 flex items-center justify-center shrink-0 overflow-hidden shadow-sm">
            <img
              src={previewUrl}
              alt="Beneficiary Photo Preview"
              className="w-full h-full object-cover rounded-xl"
              onError={() => setImageError(true)}
            />
          </div>

          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-gray-800 dark:text-gray-200 flex items-center gap-1.5">
              <i className="mgc_check_circle_fill text-green-500 text-base"></i>
              <span>Photo Attached</span>
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              Image is ready and will be saved with the profile.
            </p>
            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-primary bg-primary/10 hover:bg-primary/20 rounded-lg transition"
              >
                <i className="mgc_upload_2_line text-sm"></i>
                <span>Change Photo</span>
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
            <i className="mgc_camera_2_line"></i>
          </div>
          <p className="text-sm font-semibold text-gray-700 dark:text-gray-200">
            Click to upload or drag & drop photo
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            JPG, PNG, WEBP, GIF (Max 5 MB)
          </p>
        </div>
      )}
    </div>
  );
};

export default PhotoUploader;
