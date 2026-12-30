import { useState } from "react";
import type { AssetItem, AssetItemPayload } from "@/interface/assetInterface";

const UNITS = ["Nos", "Pcs", "Set", "Unit", "Pair", "Box"];

interface AssetItemFormProps {
  categoryId: number;
  categoryName: string;
  editing: AssetItem | null;
  onSave: (data: AssetItemPayload) => void;
  onCancel: () => void;
  saving: boolean;
}

const blockNonAlpha = (e: React.KeyboardEvent<HTMLInputElement>) => {
  if (e.key.length === 1 && !/^[a-zA-Z ]$/.test(e.key) && !e.ctrlKey && !e.metaKey)
    e.preventDefault();
};

const sanitizeAlpha = (val: string) => val.replace(/[^a-zA-Z ]/g, "");

const AssetItemForm = ({ categoryId, categoryName, editing, onSave, onCancel, saving }: AssetItemFormProps) => {
  const [name, setName] = useState(editing?.name || "");
  const [unit, setUnit] = useState(editing?.unit || "Nos");
  const [location, setLocation] = useState(editing?.location || "");
  const [status, setStatus] = useState(editing?.status || "A");
  const [nameError, setNameError] = useState("");
  const [locationError, setLocationError] = useState("");

  const handleNameChange = (val: string) => {
    const clean = sanitizeAlpha(val);
    setName(clean);
    setNameError(clean.trim() ? "" : "Item name is required");
  };

  const handleLocationChange = (val: string) => {
    const clean = sanitizeAlpha(val);
    setLocation(clean);
    setLocationError(clean && !clean.trim() ? "Location cannot be only spaces" : "");
  };

  const handleSave = () => {
    if (!name.trim()) { setNameError("Item name is required"); return; }
    if (locationError) return;
    onSave({ id: editing?.id ?? null, name: name.trim(), category_id: categoryId, unit, location: location.trim() || null, status });
  };

  return (
    <div className="card p-5 mb-4">
      <h5 className="text-base font-semibold mb-1">{editing ? "Edit Item" : "Add Item"}</h5>
      <p className="text-sm text-gray-500 mb-4">Category: <strong>{categoryName}</strong></p>
      <div className="grid md:grid-cols-4 grid-cols-1 gap-4">
        <div>
          <label className="block text-sm font-medium mb-1">Item Name <span className="text-red-500">*</span></label>
          <input
            value={name}
            onKeyDown={blockNonAlpha}
            onChange={(e) => handleNameChange(e.target.value)}
            className={`form-input w-full text-sm ${nameError ? "border-red-500 focus:border-red-500" : ""}`}
            placeholder="e.g. Dell Laptop Office Chair"
          />
          {nameError && <p className="text-red-500 text-xs mt-1">{nameError}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Unit</label>
          <select value={unit} onChange={(e) => setUnit(e.target.value)} className="form-select w-full text-sm">
            {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Location</label>
          <input
            value={location}
            onKeyDown={blockNonAlpha}
            onChange={(e) => handleLocationChange(e.target.value)}
            className={`form-input w-full text-sm ${locationError ? "border-red-500 focus:border-red-500" : ""}`}
            placeholder="e.g. Store Room"
          />
          {locationError && <p className="text-red-500 text-xs mt-1">{locationError}</p>}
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
        <button type="button" disabled={saving || !name.trim() || !!nameError}
          onClick={handleSave}
          className="inline-flex items-center rounded-md border border-transparent bg-green-500 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-green-600 disabled:opacity-50">
          {saving ? "Saving..." : editing ? "Update" : "Save"}
        </button>
        <button type="button" disabled={saving} onClick={onCancel} className="inline-flex items-center rounded-md border border-transparent bg-gray-400 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-gray-500 disabled:opacity-50">Cancel</button>
      </div>
    </div>
  );
};

export default AssetItemForm;
