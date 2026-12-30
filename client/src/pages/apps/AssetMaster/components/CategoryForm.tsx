import { useState } from "react";
import type { AssetMaster } from "@/interface/assetInterface";

interface CategoryFormProps {
  editing: AssetMaster | null;
  onSave: (name: string, desc: string, status: string) => void;
  onCancel: () => void;
  saving: boolean;
}

const blockNonAlpha = (e: React.KeyboardEvent<HTMLInputElement>) => {
  if (e.key.length === 1 && !/^[a-zA-Z ]$/.test(e.key) && !e.ctrlKey && !e.metaKey)
    e.preventDefault();
};

const sanitizeAlpha = (val: string) => val.replace(/[^a-zA-Z ]/g, "");

const CategoryForm = ({ editing, onSave, onCancel, saving }: CategoryFormProps) => {
  const [name, setName] = useState(editing?.type_name || "");
  const [desc, setDesc] = useState(editing?.description || "");
  const [status, setStatus] = useState(editing?.status || "A");
  const [nameError, setNameError] = useState("");
  const [descError, setDescError] = useState("");

  const validateDesc = (val: string) => {
    if (!val || val.trim() === "") return val ? "Description cannot be only spaces" : "";
    if (!/[a-zA-Z0-9]/.test(val)) return "Description must contain at least one letter or digit";
    return "";
  };

  const handleNameChange = (val: string) => {
    const clean = sanitizeAlpha(val);
    setName(clean);
    setNameError(clean.trim() ? "" : "Category name is required");
  };

  const handleSave = () => {
    if (!name.trim()) { setNameError("Category name is required"); return; }
    const de = validateDesc(desc);
    if (de) { setDescError(de); return; }
    onSave(name.trim(), desc, status);
  };

  return (
    <div className="card p-5 mb-4">
      <h5 className="text-base font-semibold mb-4">{editing ? "Edit Category" : "Add Category"}</h5>
      <div className="grid md:grid-cols-3 grid-cols-1 gap-4">
        <div>
          <label className="block text-sm font-medium mb-1">Category Name <span className="text-red-500">*</span></label>
          <input
            value={name}
            onKeyDown={blockNonAlpha}
            onChange={(e) => handleNameChange(e.target.value)}
            className={`form-input w-full text-sm ${nameError ? "border-red-500 focus:border-red-500" : ""}`}
            placeholder="e.g. Furniture Computer"
          />
          {nameError && <p className="text-red-500 text-xs mt-1">{nameError}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Description</label>
          <input
            value={desc}
            onChange={(e) => { setDesc(e.target.value); setDescError(validateDesc(e.target.value)); }}
            onBlur={(e) => setDescError(validateDesc(e.target.value))}
            className={`form-input w-full text-sm ${descError ? "border-red-500 focus:border-red-500" : ""}`}
            placeholder="Optional"
          />
          {descError && <p className="text-red-500 text-xs mt-1">{descError}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Status</label>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="form-select w-full text-sm">
            <option value="A">Active</option>
            <option value="I">Inactive</option>
          </select>
        </div>
      </div>
      <div className="flex justify-start gap-3 mt-6">
        <button type="button" disabled={saving || !name.trim() || !!nameError || !!descError} onClick={handleSave} className="inline-flex items-center rounded-md border border-transparent bg-green-500 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-green-600 disabled:opacity-50">
          {saving ? "Saving..." : editing ? "Update" : "Save"}
        </button>
        <button type="button" disabled={saving} onClick={onCancel} className="inline-flex items-center rounded-md border border-transparent bg-gray-400 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-gray-500 disabled:opacity-50">Cancel</button>
      </div>
    </div>
  );
};

export default CategoryForm;
