import { FormEvent, useEffect, useState, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { PageBreadcrumb, Preloader } from "@/components";
import { useAssetStore } from "@/store/assetStore";
import { handleErrorResponse, handleSuccessResponse } from "@/utils/swalAlert";
import {
  validateAssetItemForm,
  validateAssetInForm,
  getFirstValidationMessage,
} from "./components/validation";

const units = [
  "Nos",
  "Piece",
  "Packet",
  "Kg",
  "Litre",
  "Bottle",
  "Box",
  "Bag",
  "Pair",
  "Set",
  "Meter",
  "Feet",
];
const conditions = ["Good", "Under Repair", "Damaged"];

const fmtNumber = (value: number | string | null | undefined): string => {
  if (value == null || value === "") return "0";
  const num = Number(value);
  return Number.isNaN(num) ? "0" : num.toLocaleString("en-IN");
};

const AssetForm = () => {
  const { id: assetId } = useParams<{ id: string }>();
  const isEditMode = !!assetId;
  const navigate = useNavigate();

  const {
    assetItems,
    categories,
    selectedAssetItem,
    loading,
    fetchAssetItems,
    fetchAssetItemById,
    addAssetItem,
    updateAssetItem,
    addAssetIn,
    fetchCategories,
  } = useAssetStore();

  const [mode, setMode] = useState<"existing" | "new">("existing");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Form states
  const [itemForm, setItemForm] = useState({
    name: "",
    category_id: "",
    unit: "Nos",
    location: "",
    condition: "Good",
    reason: "",
    status: "Active",
  });
  const [additionalQty, setAdditionalQty] = useState("");

  const [selectedItemId, setSelectedItemId] = useState("");

  const [receiptForm, setReceiptForm] = useState({
    source: "Purchase" as "Purchase" | "Self_Entry",
    received_date: new Date().toISOString().slice(0, 10),
    vendor_donor_name: "",
    invoice_no: "",
    qty: "",
    unit_cost: "0",
    remarks: "",
    payment_mode: "Cash",
    invoice_file: null as string | null,
  });

  useEffect(() => {
    useAssetStore.setState({ selectedAssetItem: null });
    fetchCategories();
    if (isEditMode) {
      fetchAssetItemById(assetId);
    } else {
      fetchAssetItems();
    }
  }, [assetId, isEditMode]);

  // Reset unit/qty when selectedAssetItem changes to avoid stale prefill
  useEffect(() => {
    if (!isEditMode || !selectedAssetItem) return;
    setItemForm({
      name: selectedAssetItem.name || "",
      category_id: String(selectedAssetItem.category_id || ""),
      unit: selectedAssetItem.unit || "Nos",
      location: selectedAssetItem.location || "",
      condition: selectedAssetItem.condition || "Good",
      reason: selectedAssetItem.reason || "",
      status:
        selectedAssetItem.status === "I" ||
        selectedAssetItem.status === "Inactive"
          ? "Inactive"
          : "Active",
    });
    setAdditionalQty(String(Math.floor(selectedAssetItem.current_qty ?? 0)));
    setReceiptForm((prev) => ({
      ...prev,
      payment_mode: selectedAssetItem.payment_mode || "Cash",
      invoice_file: selectedAssetItem.invoice_file || null,
    }));
  }, [selectedAssetItem]);

  const activeItems = assetItems.filter(
    (item) => item.status !== "Inactive" && item.status !== "I",
  );

  const runValidation = () => {
    const newErrors: Record<string, string> = {};

    if (isEditMode) {
      const itemVal = validateAssetItemForm(itemForm);
      if (!itemVal.isValid) {
        Object.assign(newErrors, itemVal.errors);
      }
    } else {
      if (mode === "new") {
        const itemVal = validateAssetItemForm(itemForm);
        if (!itemVal.isValid) {
          Object.assign(newErrors, itemVal.errors);
        }
      } else {
        if (!selectedItemId) {
          newErrors.item_id = "Asset item is required";
        }
      }

      const receiptVal = validateAssetInForm({
        ...receiptForm,
        item_id: mode === "new" ? "new_temp" : selectedItemId,
      });
      if (!receiptVal.isValid) {
        Object.assign(newErrors, receiptVal.errors);
      }
    }

    return {
      isValid: Object.keys(newErrors).length === 0,
      newErrors,
    };
  };

  const [itemSearch, setItemSearch] = useState("");
  const [showItemDropdown, setShowItemDropdown] = useState(false);
  const itemDropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (
        itemDropdownRef.current &&
        !itemDropdownRef.current.contains(e.target as Node)
      ) {
        setShowItemDropdown(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const filteredItems = activeItems.filter(
    (item) =>
      item.name.toLowerCase().includes(itemSearch.toLowerCase()) ||
      item.code.toLowerCase().includes(itemSearch.toLowerCase()),
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    const { isValid, newErrors } = runValidation();
    if (!isValid) {
      setErrors(newErrors);
      handleErrorResponse(
        isEditMode ? "Edit Asset Item" : "Asset Entry",
        "save",
        getFirstValidationMessage(
          newErrors,
          "Please check the fields and try again.",
        ),
      );
      return;
    }

    setIsSubmitting(true);

    try {
      if (isEditMode) {
        // Edit Mode: Update master item details
        const success = await updateAssetItem({
          id: Number(assetId),
          name: itemForm.name,
          category_id: Number(itemForm.category_id),
          unit: itemForm.unit,
          location: itemForm.location,
          condition: itemForm.condition,
          reason: itemForm.reason || null,
          status: itemForm.status === "Active" ? "A" : "I",
          payment_mode: receiptForm.payment_mode,
          invoice_file: receiptForm.invoice_file,
        });

        if (success) {
          const qty = Number(additionalQty);
          const originalQty = Number(selectedAssetItem?.current_qty ?? 0);
          if (qty > 0 && qty !== originalQty) {
            await addAssetIn({
              item_id: Number(assetId),
              qty,
              unit_cost: 0,
              source: "Self_Entry",
              vendor_donor_name: "Manual Update",
              invoice_no: "",
              received_date: new Date().toISOString().slice(0, 10),
              remarks: "Quantity updated via edit",
            });
          }
          handleSuccessResponse("Asset Item", "updated", null);
          navigate("/apps/asset-management");
        }
      } else {
        // Add Mode: incoming log
        let itemIdToUse = selectedItemId;

        if (mode === "new") {
          // Create the asset item first
          const newItemId = await addAssetItem({
            name: itemForm.name,
            category_id: Number(itemForm.category_id),
            unit: itemForm.unit,
            location: itemForm.location,
            condition: itemForm.condition,
            reason: itemForm.reason || null,
            status: "A",
          });

          if (!newItemId || newItemId === true) {
            // If store didn't return ID or failed
            setIsSubmitting(false);
            return;
          }
          itemIdToUse = String(newItemId);
        }

        // Add receipt
        const isSelfEntry = mode === "new" || receiptForm.source === "Self_Entry";
        const success = await addAssetIn({
          item_id: Number(itemIdToUse),
          qty: Number(receiptForm.qty),
          unit_cost: isSelfEntry ? 0 : (Number(receiptForm.unit_cost) || 0),
          source: mode === "new" ? "Self_Entry" : receiptForm.source,
          vendor_donor_name: mode === "new" ? "Opening Balance" : receiptForm.vendor_donor_name,
          invoice_no: mode === "new" ? "" : receiptForm.invoice_no,
          received_date: receiptForm.received_date,
          remarks: mode === "new" ? "Initial entry" : receiptForm.remarks,
          payment_mode: mode === "new" ? "Cash" : receiptForm.payment_mode,
          invoice_file: mode === "new" ? null : receiptForm.invoice_file,
        });

        if (success) {
          handleSuccessResponse("Asset", "recorded", null);
          navigate("/apps/asset-management");
        }
      }
    } catch (err: any) {
      handleErrorResponse(
        isEditMode ? "Asset Item" : "Asset Entry",
        "save",
        err,
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading && isEditMode && !selectedAssetItem) {
    return (
      <div className="flex justify-center items-center h-64">
        <Preloader />
      </div>
    );
  }

  return (
    <div>
      <PageBreadcrumb
        title={isEditMode ? "Edit Asset Item" : "Asset Entry"}
        name={isEditMode ? "Edit Asset Item" : "Asset Entry"}
        breadCrumbItems={[
          "Apps",
          "Asset Management",
          isEditMode ? "Edit Item" : "Add Entry",
        ]}
      />

      <div className="mt-6">
        <div className="card p-6">
          <form onSubmit={handleSubmit}>
            {/* 1. Item Selection Toggle (Only in Add Mode) */}
            {!isEditMode && (
              <div className="mb-6">
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                  Item Selection
                </label>
                <div className="flex gap-4">
                  <label className="inline-flex items-center cursor-pointer">
                    <input
                      type="radio"
                      className="form-radio text-primary focus:ring-primary"
                      name="itemMode"
                      value="existing"
                      checked={mode === "existing"}
                      onChange={() => {
                        setMode("existing");
                        setErrors({});
                      }}
                    />
                    <span className="ms-2 text-sm font-medium text-slate-900 dark:text-slate-300">
                      Existing Asset Item
                    </span>
                  </label>
                  <label className="inline-flex items-center cursor-pointer">
                    <input
                      type="radio"
                      className="form-radio text-primary focus:ring-primary"
                      name="itemMode"
                      value="new"
                      checked={mode === "new"}
                      onChange={() => {
                        setMode("new");
                        setErrors({});
                      }}
                    />
                    <span className="ms-2 text-sm font-medium text-slate-900 dark:text-slate-300">
                      Create New Item Details
                    </span>
                  </label>
                </div>
              </div>
            )}

            {/* Existing Item Dropdown (Only in Add Mode + Existing Mode) */}
            {!isEditMode && mode === "existing" && (
              <div className="mb-6 p-4 bg-white dark:bg-slate-800/50 rounded border border-slate-200 dark:border-slate-700">
                <h3 className="text-base font-semibold mb-4 text-slate-900 dark:text-white">
                  Select Existing Item
                </h3>
                <div className="max-w-md">
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Asset Item *
                  </label>
                  <div className="relative" ref={itemDropdownRef}>
                    <div
                      className={`form-input w-full text-sm flex items-center justify-between cursor-pointer ${
                        errors.item_id
                          ? "border-red-500 focus:border-red-500 focus:ring-red-500"
                          : ""
                      }`}
                      onClick={() => setShowItemDropdown((prev) => !prev)}
                    >
                      <span
                        className={
                          selectedItemId
                            ? "text-slate-900 dark:text-white"
                            : "text-slate-400"
                        }
                      >
                        {selectedItemId
                          ? (() => {
                              const found = activeItems.find(
                                (i) => String(i.id) === selectedItemId,
                              );
                              return found
                                ? `${found.code} — ${found.name}`
                                : "Select Asset Item";
                            })()
                          : "Select Asset Item"}
                      </span>
                      <i
                        className={`mgc_down_line text-sm text-slate-400 transition-transform ${showItemDropdown ? "rotate-180" : ""}`}
                      />
                    </div>

                    {showItemDropdown && (
                      <div className="absolute z-50 mt-1 w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg overflow-hidden">
                        {/* Search input */}
                        <div className="p-2 border-b border-slate-100 dark:border-slate-700">
                          <div className="relative">
                            <i className="mgc_search_line absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm" />
                            <input
                              type="text"
                              autoFocus
                              placeholder="Search by name or code..."
                              value={itemSearch}
                              onChange={(e) => setItemSearch(e.target.value)}
                              className="w-full pl-8 pr-3 py-1.5 text-sm border border-slate-200 dark:border-slate-600 rounded-md bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-primary"
                            />
                          </div>
                        </div>

                        {/* Options */}
                        <ul className="max-h-52 overflow-y-auto">
                          {filteredItems.length > 0 ? (
                            filteredItems.map((item) => (
                              <li
                                key={item.id}
                                onClick={() => {
                                  setSelectedItemId(String(item.id));
                                  setItemSearch("");
                                  setShowItemDropdown(false);
                                  if (errors.item_id)
                                    setErrors((prev) => ({
                                      ...prev,
                                      item_id: "",
                                    }));
                                }}
                                className={`px-3 py-2.5 text-sm cursor-pointer flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors ${
                                  selectedItemId === String(item.id)
                                    ? "bg-primary/5 text-primary font-medium"
                                    : "text-slate-800 dark:text-slate-200"
                                }`}
                              >
                                <div>
                                  <span className="font-mono text-xs text-slate-400 mr-2">
                                    {item.code}
                                  </span>
                                  <span>{item.name}</span>
                                </div>
                                <span className="text-xs text-slate-400 ml-2 shrink-0">
                                  {fmtNumber(item.current_qty)}{" "}
                                  {item.unit || "Nos"}
                                </span>
                              </li>
                            ))
                          ) : (
                            <li className="px-3 py-4 text-sm text-center text-slate-400">
                              No items found
                            </li>
                          )}
                        </ul>
                      </div>
                    )}
                  </div>
                  {errors.item_id && (
                    <p className="text-red-500 text-sm mt-1">
                      {errors.item_id}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Item Details Form (For Edit Mode OR Add Mode + New Mode) */}
            {(isEditMode || mode === "new") && (
              <div className="mb-6 p-4 bg-white dark:bg-slate-800/50 rounded border border-slate-200 dark:border-slate-700">
                <h3 className="text-base font-semibold mb-4 text-slate-900 dark:text-white">
                  {isEditMode ? "Item Details" : "New Item Details"}
                </h3>
                <div className="grid md:grid-cols-2 grid-cols-1 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Item Name *
                    </label>
                    <input
                      type="text"
                      className={`form-input w-full text-sm ${
                        errors.name
                          ? "border-red-500 focus:border-red-500 focus:ring-red-500"
                          : ""
                      }`}
                      placeholder="e.g. Dell Laptop, Office Desk"
                      value={itemForm.name}
                      onChange={(e) => {
                        setItemForm({ ...itemForm, name: e.target.value });
                        if (errors.name)
                          setErrors((prev) => ({ ...prev, name: "" }));
                      }}
                    />
                    {errors.name && (
                      <p className="text-red-500 text-sm mt-1">{errors.name}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Category *
                    </label>
                    <select
                      className={`form-select w-full text-sm ${
                        errors.category_id
                          ? "border-red-500 focus:border-red-500"
                          : ""
                      }`}
                      value={itemForm.category_id}
                      onChange={(e) => {
                        setItemForm({
                          ...itemForm,
                          category_id: e.target.value,
                        });
                        if (errors.category_id)
                          setErrors((prev) => ({ ...prev, category_id: "" }));
                      }}
                    >
                      <option value="">Select Category</option>
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                    {errors.category_id && (
                      <p className="text-red-500 text-sm mt-1">
                        {errors.category_id}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Unit *
                    </label>
                    <select
                      className="form-select w-full text-sm"
                      value={itemForm.unit}
                      onChange={(e) =>
                        setItemForm({ ...itemForm, unit: e.target.value })
                      }
                    >
                      {[...new Set([itemForm.unit, ...units])].map((u) => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Location Detail
                    </label>
                    <input
                      type="text"
                      className={`form-input w-full text-sm ${errors.location ? "border-red-500" : ""}`}
                      placeholder="e.g. Room 101, IT Lab"
                      value={itemForm.location}
                      onChange={(e) => {
                        const val = e.target.value;
                        setItemForm({ ...itemForm, location: val });
                        if (val.trim() && !/[a-zA-Z0-9]/.test(val))
                          setErrors((prev) => ({
                            ...prev,
                            location:
                              "Location must contain at least one letter or digit",
                          }));
                        else setErrors((prev) => ({ ...prev, location: "" }));
                      }}
                    />
                    {errors.location && (
                      <p className="text-red-500 text-sm mt-1">
                        {errors.location}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Condition
                    </label>
                    <select
                      className="form-select w-full text-sm"
                      value={itemForm.condition}
                      onChange={(e) =>
                        setItemForm({ ...itemForm, condition: e.target.value, reason: e.target.value === "Good" ? "" : itemForm.reason })
                      }
                    >
                      {conditions.map((cond) => (
                        <option key={cond} value={cond}>
                          {cond}
                        </option>
                      ))}
                    </select>
                  </div>

                  {itemForm.condition !== "Good" && (
                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                        Reason
                        <span className="ml-1 text-xs text-slate-400 font-normal">
                          (e.g. why it is {itemForm.condition})
                        </span>
                      </label>
                      <textarea
                        rows={3}
                        className="form-input w-full text-sm resize-none"
                        placeholder={`Describe why this asset is "${itemForm.condition}"…`}
                        value={itemForm.reason}
                        onChange={(e) =>
                          setItemForm({ ...itemForm, reason: e.target.value })
                        }
                      />
                    </div>
                  )}

                  {isEditMode && (
                    <div>
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                        Status
                      </label>
                      <select
                        className="form-select w-full text-sm"
                        value={itemForm.status}
                        onChange={(e) =>
                          setItemForm({ ...itemForm, status: e.target.value })
                        }
                      >
                        <option value="Active">Active</option>
                        <option value="Inactive">Inactive</option>
                      </select>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 2. Receipt Details */}
            {(isEditMode || !isEditMode) && (
              <div className="mb-6 p-4 bg-white dark:bg-slate-800/50 rounded border border-slate-200 dark:border-slate-700">
                <h3 className="text-base font-semibold mb-4 text-slate-900 dark:text-white">
                  Received Details
                </h3>
                <div className="grid md:grid-cols-2 grid-cols-1 gap-4">
                  {!isEditMode && mode === "existing" && (
                    <div>
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                        Source Type
                      </label>
                      <select
                        className="form-select w-full text-sm"
                        value={receiptForm.source}
                        onChange={(e) => {
                          const newSource = e.target.value as "Purchase" | "Self_Entry";
                          setReceiptForm((prev) => ({
                            ...prev,
                            source: newSource,
                            unit_cost: newSource === "Self_Entry" ? "0" : (prev.unit_cost === "0" ? "" : prev.unit_cost),
                          }));
                        }}
                      >
                        <option value="Purchase">Purchase</option>
                        <option value="Self_Entry">Self Entry</option>
                      </select>
                    </div>
                  )}

                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Received Date *
                    </label>
                    <input
                      type="date"
                      className={`form-input w-full text-sm ${
                        errors.received_date ? "border-red-500" : ""
                      }`}
                      value={receiptForm.received_date}
                      onChange={(e) => {
                        setReceiptForm({
                          ...receiptForm,
                          received_date: e.target.value,
                        });
                        if (errors.received_date)
                          setErrors((prev) => ({ ...prev, received_date: "" }));
                      }}
                    />
                    {errors.received_date && (
                      <p className="text-red-500 text-sm mt-1">
                        {errors.received_date}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Quantity Received {!isEditMode && "*"}
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      className={`form-input w-full text-sm ${
                        errors.qty ? "border-red-500" : ""
                      }`}
                      placeholder="0"
                      value={isEditMode ? additionalQty : receiptForm.qty}
                      onChange={(e) => {
                        const val = e.target.value.replace(/[^0-9]/g, "");
                        if (isEditMode) {
                          setAdditionalQty(val);
                        } else {
                          setReceiptForm({ ...receiptForm, qty: val });
                          if (errors.qty) setErrors((prev) => ({ ...prev, qty: "" }));
                        }
                      }}
                    />
                    {errors.qty && (
                      <p className="text-red-500 text-sm mt-1">{errors.qty}</p>
                    )}
                    {isEditMode && (
                      <p className="text-xs text-slate-400 mt-1">Unit: <strong>{selectedAssetItem?.unit || itemForm.unit}</strong> · Leave blank to keep current quantity</p>
                    )}
                  </div>
                  {((!isEditMode && mode === "existing") || isEditMode) && (
                    <>
                      {!isEditMode && (
                        <div>
                          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                            Vendor / Provider Name
                          </label>
                          <input
                            type="text"
                            className="form-input w-full text-sm"
                            placeholder="e.g. ABC Electronics"
                            value={receiptForm.vendor_donor_name}
                            onChange={(e) =>
                              setReceiptForm({ ...receiptForm, vendor_donor_name: e.target.value })
                            }
                          />
                        </div>
                      )}
                      {!isEditMode && receiptForm.source !== "Self_Entry" && (
                        <div>
                          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                            Unit Cost (₹)
                          </label>
                          <input
                            type="text"
                            className="form-input w-full text-sm"
                            placeholder="0.00"
                            value={receiptForm.unit_cost}
                            onChange={(e) => {
                              const val = e.target.value.replace(/[^0-9.]/g, "");
                              setReceiptForm({ ...receiptForm, unit_cost: val });
                            }}
                          />
                          {Number(receiptForm.unit_cost) > 0 && (
                            <p className="text-xs text-orange-600 dark:text-orange-400 mt-1">
                              Note: ₹{(Number(receiptForm.unit_cost) * Number(receiptForm.qty || 0)).toLocaleString("en-IN")} will be deducted from NGO Funds.
                            </p>
                          )}
                        </div>
                      )}
                      {!isEditMode && (
                        <div>
                          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                            Invoice No
                          </label>
                          <input
                            type="text"
                            className="form-input w-full text-sm"
                            placeholder="INV-XXXX"
                            value={receiptForm.invoice_no}
                            onChange={(e) =>
                              setReceiptForm({ ...receiptForm, invoice_no: e.target.value })
                            }
                          />
                        </div>
                      )}
                      <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                          Payment Mode
                        </label>
                        <select
                          className="form-select w-full text-sm disabled:opacity-50"
                          value={receiptForm.payment_mode || "Cash"}
                          onChange={(e) =>
                            setReceiptForm({ ...receiptForm, payment_mode: e.target.value })
                          }
                          disabled={isEditMode}
                        >
                          <option value="Cash">Cash</option>
                          <option value="Online">Online</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                          {isEditMode ? "Uploaded Invoice" : "Upload Invoice"}
                        </label>
                        {isEditMode ? (
                          receiptForm.invoice_file ? (
                            <button
                              type="button"
                              onClick={() => {
                                const newTab = window.open();
                                if (newTab) {
                                  if (receiptForm.invoice_file?.startsWith("data:application/pdf")) {
                                    newTab.document.write(
                                      `<iframe src="${receiptForm.invoice_file}" width="100%" height="100%" style="border: none;"></iframe>`
                                    );
                                  } else {
                                    newTab.document.write(
                                      `<img src="${receiptForm.invoice_file}" style="max-width: 100%;" />`
                                    );
                                  }
                                }
                              }}
                              className="text-blue-500 hover:underline text-sm font-medium block mt-2"
                            >
                              View Invoice
                            </button>
                          ) : (
                            <span className="text-sm text-slate-500 mt-2 block">No invoice uploaded</span>
                          )
                        ) : (
                          <input
                            type="file"
                            className="form-input w-full text-sm"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                const reader = new FileReader();
                                reader.onloadend = () => {
                                  setReceiptForm({ ...receiptForm, invoice_file: reader.result as string });
                                };
                                reader.readAsDataURL(file);
                              }
                            }}
                          />
                        )}
                      </div>
                      {!isEditMode && (
                        <div className="md:col-span-2">
                          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                            Remarks
                          </label>
                          <textarea
                            rows={2}
                            className="form-textarea w-full text-sm"
                            placeholder="Any additional notes..."
                            value={receiptForm.remarks}
                            onChange={(e) =>
                              setReceiptForm({ ...receiptForm, remarks: e.target.value })
                            }
                          ></textarea>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Form Actions */}
            <div className="flex justify-start gap-3 mt-6">
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center rounded-md border border-transparent bg-green-500 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-green-600 disabled:opacity-50 flex gap-2"
              >
                {isSubmitting ? (
                  <>
                    <span className="animate-spin border-2 border-white border-t-transparent rounded-full w-4 h-4" />
                    Saving...
                  </>
                ) : isEditMode ? (
                  "Update Details"
                ) : (
                  "Record Entry"
                )}
              </button>
              <button
                type="button"
                className="inline-flex items-center rounded-md border border-transparent bg-gray-400 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-gray-500 disabled:opacity-50"
                onClick={() => navigate("/apps/asset-management")}
                disabled={isSubmitting}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AssetForm;
