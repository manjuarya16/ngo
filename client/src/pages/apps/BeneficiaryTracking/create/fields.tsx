import React, { useState, useRef, useEffect } from "react";
import type { BeneficiaryTrackingFormFieldsProps, SearchableOption, SearchableSelectProps } from "@/interface/beneficiaryMasterInterface";
import { useNavigate } from "react-router-dom";

const SearchableSelect: React.FC<SearchableSelectProps> = ({
  options,
  value,
  onChange,
  placeholder = "Select...",
  disabled = false,
  error = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectedOption = options.find((opt) => opt.value === value);
  const showSearch = options.length > 10;
  const filteredOptions = options.filter((opt) =>
    opt.label.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  return (
    <div ref={containerRef} className="relative w-full">
      <div
        className={`form-input w-full cursor-pointer flex items-center justify-between min-h-[38px] text-sm py-1.5 px-3 rounded border bg-white dark:bg-slate-900 ${disabled ? "bg-gray-100 dark:bg-gray-800 cursor-not-allowed opacity-60" : ""
          } ${error ? "border-red-500" : "border-gray-300 dark:border-slate-700"}`}
        onClick={() => !disabled && setIsOpen(!isOpen)}
      >
        <span
          className={
            selectedOption
              ? "text-slate-900 dark:text-slate-100"
              : "text-gray-400"
          }
        >
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <i
          className={`mgc_down_line text-gray-400 transition-transform ${isOpen ? "rotate-180" : ""
            }`}
        />
      </div>

      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg shadow-lg max-h-60 overflow-y-auto">
          {showSearch && (
            <div className="p-2 sticky top-0 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800">
              <input
                type="text"
                className="form-input w-full text-xs py-1 px-2.5"
                placeholder="Search..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onClick={(e) => e.stopPropagation()}
                autoFocus
              />
            </div>
          )}
          <div className="py-1">
            {filteredOptions.length > 0 ? (
              filteredOptions.map((opt) => (
                <div
                  key={opt.value}
                  className={`px-3 py-2 text-sm cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-850 flex items-center justify-between ${opt.value === value
                    ? "bg-blue-50/50 dark:bg-blue-900/20 text-blue-600 font-medium"
                    : "text-slate-700 dark:text-slate-300"
                    }`}
                  onClick={() => {
                    onChange(Number(opt.value) || null);
                    setIsOpen(false);
                    setSearchTerm("");
                  }}
                >
                  <span>{opt.label}</span>
                  {opt.value === value && (
                    <i className="mgc_check_line text-blue-500" />
                  )}
                </div>
              ))
            ) : (
              <div className="px-3 py-2 text-xs text-slate-400 text-center">
                No results found
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export const BeneficiaryTrackingFormFields = ({
  id,
  errors,
  beneficiarySearch,
  setBeneficiarySearch,
  beneficiary,
  setBeneficiary,
  beneficiaryError,
  showResults,
  setShowResults,
  searchResults,
  setSearchResults,
  clearFieldError,
  getCategoryName,
  highlightMatch,
  handleSelectBeneficiary,

  selectedCategory,
  setSelectedCategory,
  stockEntryType,
  setStockEntryType,
  quantity,
  setQuantity,
  unit,
  setUnit,
  distributionDate,
  setDistributionDate,
  remarks,
  setRemarks,
  selectedItem,
  setSelectedItem,
  categories,
  items,
  stockItems,
  detectUnit,
  addBenefitToHistory,
  paymentMode,
  setPaymentMode,
  source,
  setSource,
  isSubmitting,
  isUpdating,
  editingHistoryIndex,
  isBeneficiaryActive,
  currentUserName,

  history,
  handleEditHistoryItem,
  handleDeleteHistoryItem,
  resetDistributionForm,
}: BeneficiaryTrackingFormFieldsProps) => {
  const navigate = useNavigate();

  return (
    <>
      {/* 1. Beneficiary Details */}
      <div className="card p-4 mb-6 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 rounded-lg">
        <h4 className="font-semibold mb-3 text-sm text-slate-700 dark:text-slate-300">
          1. Beneficiary Details (for auto-tracking)
        </h4>
        <div className="grid md:grid-cols-2 grid-cols-1 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Beneficiary Search
            </label>
            <input
              type="text"
              className={`form-input w-full text-sm ${errors.beneficiarySearch ? "border-red-500" : ""}`}
              value={beneficiarySearch}
              placeholder="Code, Name, Mobile"
              onChange={(e) => {
                setBeneficiarySearch(e.target.value);
                if (beneficiary) setBeneficiary(null);
                clearFieldError("beneficiarySearch");
              }}
            />
            {errors.beneficiarySearch && (
              <p className="text-xs text-danger mt-1">
                {errors.beneficiarySearch}
              </p>
            )}
            {beneficiaryError && (
              <p className="text-xs text-danger mt-1">{beneficiaryError}</p>
            )}
          </div>
          <div>
            {beneficiary ? (
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Selected Beneficiary
                </label>
                <div className="flex items-center justify-between border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/50 rounded-lg p-3 shadow-sm">
                  <div>
                    <h5 className="font-semibold text-slate-800 dark:text-slate-200">
                      {beneficiary.first_name} {beneficiary.last_name}
                    </h5>
                    <p className="text-xs text-slate-500 mt-0.5">
                      <span className="font-medium text-slate-600 dark:text-slate-400">
                        Code:
                      </span>{" "}
                      {beneficiary.beneficiary_code || "—"} |{" "}
                      <span className="font-medium text-slate-600 dark:text-slate-400">
                        Mobile:
                      </span>{" "}
                      {beneficiary.mobile_no || "—"}
                    </p>
                    <p className="text-xs text-slate-500">
                      <span className="font-medium text-slate-600 dark:text-slate-400">
                        Category:
                      </span>{" "}
                      {getCategoryName(beneficiary.benefit_category_id) ||
                        beneficiary.category ||
                        "—"}
                    </p>
                    <div className="text-xs text-slate-500 mt-1">
                      <span className="font-medium text-slate-600 dark:text-slate-400">
                        Status:
                      </span>{" "}
                      <span
                        className={`px-2 py-0.5 inline-flex text-xs leading-5 font-semibold rounded-full ${(beneficiary.status || "active").toLowerCase() === "active" ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300" : "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300"}`}
                      >
                        {beneficiary.status || "Active"}
                      </span>
                    </div>
                  </div>
                  <div>
                    <button
                      type="button"
                      className="btn btn-sm bg-danger/10 text-danger hover:bg-danger hover:text-white"
                      onClick={() => {
                        setBeneficiary(null);
                        setBeneficiarySearch("");
                        setSearchResults([]);
                        setShowResults(false);
                        clearFieldError("beneficiarySearch");
                      }}
                    >
                      Change
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div>
                {/* <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Found Beneficiary
                </label>
                <input
                  type="text"
                  className="form-input w-full text-sm bg-slate-100 dark:bg-slate-900 border-dashed text-slate-500"
                  value="None selected"
                  readOnly
                /> */}
              </div>
            )}
          </div>

          {showResults && !beneficiary && (
            <div className="md:col-span-2 mt-2">
              {searchResults.length > 0 ? (
                <div className="overflow-x-auto border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 shadow-sm">
                  <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700 text-sm text-left">
                    <thead className="bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                      <tr>
                        <th className="px-4 py-2">#</th>
                        <th className="px-4 py-2">Code</th>
                        <th className="px-4 py-2">Name</th>
                        <th className="px-4 py-2">Mobile</th>
                        <th className="px-4 py-2">Benefit Category</th>
                        <th className="px-4 py-2">Status</th>
                        <th className="px-4 py-2 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-700 bg-white dark:bg-slate-900">
                      {searchResults.map((b, idx) => (
                        <tr
                          key={b.id || b.uuid || idx}
                          className="hover:bg-slate-50 dark:hover:bg-slate-800/50"
                        >
                          <td className="px-4 py-2">{idx + 1}</td>
                          <td className="px-4 py-2 font-mono text-xs">
                            {highlightMatch(
                              b.beneficiary_code || "",
                              beneficiarySearch || "",
                            )}
                          </td>
                          <td className="px-4 py-2">
                            {highlightMatch(
                              `${b.first_name || ""} ${b.last_name || ""}`,
                              beneficiarySearch || "",
                            )}
                          </td>
                          <td className="px-4 py-2">
                            {highlightMatch(
                              String(b.mobile_no || ""),
                              beneficiarySearch || "",
                            )}
                          </td>
                          <td className="px-4 py-2">
                            {getCategoryName(b.benefit_category_id) ||
                              b.category ||
                              "—"}
                          </td>
                          <td className="px-4 py-2">
                            <span
                              className={`px-2 py-0.5 inline-flex text-xs leading-5 font-semibold rounded-full ${(b.status || "active").toLowerCase() === "active" ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300" : "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300"}`}
                            >
                              {b.status || "Active"}
                            </span>
                          </td>
                          <td className="px-4 py-2 text-right">
                            <button
                              type="button"
                              className="btn btn-sm bg-primary text-white text-xs"
                              onClick={() => handleSelectBeneficiary(b)}
                            >
                              Select
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-4 text-center border border-dashed border-slate-200 dark:border-slate-700 rounded-lg text-slate-500 text-sm bg-white dark:bg-slate-900">
                  No beneficiaries found.
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 2. Benefit Distribution */}
      <div className="card p-6 mb-6">
        <h3 className="font-semibold mb-4">2. Benefit Distribution</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Stock Entry Type */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Stock Entry Type <span className="text-red-500 ms-1">*</span>
            </label>
            <select
              className={`form-select w-full text-sm ${errors.stockEntryType ? "border-red-500" : ""}`}
              value={stockEntryType}
              onChange={(e) => {
                const val = e.target.value;
                setStockEntryType(val);
                clearFieldError("stockEntryType");
                
                if (val === "3") {
                  const finAssistance = categories.find(
                    (c: any) => c.type_name?.toUpperCase() === "FINANCIAL ASSISTANCE"
                  );
                  if (finAssistance) {
                    setSelectedCategory(finAssistance.id);
                    const newUnit = detectUnit(finAssistance.type_name || "", "");
                    setUnit(newUnit);
                  } else {
                    setSelectedCategory(null);
                  }
                } else {
                  setSelectedCategory(null);
                }

                setSelectedItem(null);
                setQuantity("");
                setRemarks("");
              }}
            >
              <option value="">— Select Type —</option>
              <option value="1">Consumable</option>
              <option value="2">Non-Consumable</option>
              <option value="3">Finance</option>
            </select>
            {errors.stockEntryType && (
              <p className="text-xs text-danger mt-1">
                {errors.stockEntryType}
              </p>
            )}
          </div>

          {/* Benefit Type (Category) */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Benefit Type <span className="text-red-500 ms-1">*</span>
            </label>
            <SearchableSelect
              options={categories
                .filter((c: any) => {
                  if (!stockEntryType) return true;
                  // Fallback just in case the browser has cached the old response without category_type
                  const cType = c.category_type !== undefined 
                    ? c.category_type 
                    : (c.type_name?.toUpperCase() === 'FINANCIAL ASSISTANCE' ? 3 : 1);
                  return String(cType) === String(stockEntryType);
                })
                .map((c: any) => ({
                  label: c.type_name,
                  value: c.id,
                }))}
              value={selectedCategory}
              placeholder="Select"
              error={!!errors.selectedCategory}
              onChange={(catId) => {
                setSelectedCategory(catId);
                clearFieldError("selectedCategory");
              }}
            />
            {errors.selectedCategory && (
              <p className="text-sm text-red-500 mt-1">
                {errors.selectedCategory}
              </p>
            )}
          </div>

          {/* Item / Subtype */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Item / Subtype <span className="text-red-500 ms-1">*</span>
            </label>
            <SearchableSelect
              options={items.map((it: any) => {
                  const selectedCat = categories.find((c: any) => c.id === selectedCategory);
                  const isFinancial = selectedCat?.type_name?.toUpperCase() === 'FINANCIAL ASSISTANCE';

                  if (isFinancial) {
                    return {
                      label: it.type_name,
                      value: it.id,
                    };
                  }

                  const stockItem = stockItems.find(
                    (si: any) => Number(si.benefit_item_id) === Number(it.id) || Number(si.asset_item_id) === Number(it.id)
                  );
                  const stockCount = stockItem ? Number(stockItem.current_stock || 0) : 0;
                  const unitStr = stockItem && stockItem.unit ? ` ${stockItem.unit}` : "";
                  return {
                    label: `${it.type_name || it.name} (${stockCount}${unitStr} available)`,
                    value: it.id,
                  };
                })}
              value={selectedItem}
              placeholder={
                !selectedCategory
                  ? "Select category first"
                  : items.length
                    ? "Select"
                    : "No subtypes available for this type"
              }
              disabled={!selectedCategory || !items.length}
              error={!!errors.selectedItem}
              onChange={(itemId) => {
                setSelectedItem(itemId);
                clearFieldError("selectedItem");

                const selectedCat = categories.find(
                  (c: any) => c.id === selectedCategory,
                );
                const selectedItemObj = items.find((i: any) => i.id === itemId);
                const categoryName = selectedCat?.type_name || "";
                const itemName =
                  selectedItemObj?.type_name || selectedItemObj?.name || "";
                  
                const stockItem = stockItems.find(
                  (si: any) => Number(si.benefit_item_id) === Number(itemId) || Number(si.asset_item_id) === Number(itemId)
                );
                const newUnit = stockItem?.unit || detectUnit(categoryName, itemName);
                setUnit(newUnit);
              }}
            />
            {errors.selectedItem && (
              <p className="text-sm text-red-500 mt-1">{errors.selectedItem}</p>
            )}
          </div>

          {/* Quantity / Amount / Number */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              {stockEntryType === "3" ? "Amount" : "Quantity"} <span className="text-red-500 ms-1">*</span>
            </label>
            <input
              className={`form-input w-full ${errors.quantity ? "border-red-500" : ""}`}
              value={quantity}
              onChange={(e) => {
                const val = e.target.value
                  .replace(/[^0-9.]/g, "")
                  .replace(/(\..*?)\..*/g, "$1");
                setQuantity(val);
                clearFieldError("quantity");
              }}
            />
            {errors.quantity && (
              <p className="text-sm text-red-500 mt-1">
                {(() => {
                  const label = stockEntryType === "3" ? "Amount" : "Quantity";
                  return errors.quantity.replace("Quantity", label);
                })()}
              </p>
            )}
          </div>

          {/* Unit */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Unit</label>
            <input
              className="form-input w-full bg-gray-100 dark:bg-gray-800 cursor-not-allowed opacity-60"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              placeholder="Kg"
              disabled
            />
          </div>

          {/* Payment Mode (only for Financial Assistance/Finance) */}
          {stockEntryType === "3" && (
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Payment Mode <span className="text-red-500 ms-1">*</span>
              </label>
              <select
                className="form-input w-full"
                value={paymentMode}
                onChange={(e) => setPaymentMode(e.target.value)}
              >
                <option value="Cash">Cash</option>
                <option value="Online">Online</option>
              </select>
            </div>
          )}

          {/* Distribution Date */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Distribution Date <span className="text-red-500 ms-1">*</span>
            </label>
            <input
              type="date"
              className={`form-input w-full ${errors.distributionDate ? "border-red-500" : ""}`}
              value={distributionDate}
              onChange={(e) => {
                setDistributionDate(e.target.value);
                clearFieldError("distributionDate");
              }}
            />
            {errors.distributionDate && (
              <p className="text-sm text-red-500 mt-1">
                {errors.distributionDate}
              </p>
            )}
          </div>

          {/* Distributed By (current user) */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Distributed by</label>
            <input
              type="text"
              className="form-input w-full bg-gray-100 dark:bg-gray-900 cursor-not-allowed"
              value={currentUserName || "Not logged in"}
              readOnly
            />
          </div>

          {/* Source */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Source</label>
            <input
              className="form-input w-full bg-gray-100 dark:bg-gray-900 cursor-not-allowed text-gray-500"
              value={source || "Beneficiary"}
              disabled
              placeholder="e.g. Purchase, Donation, Self Entry"
            />
          </div>

          {/* Remarks */}
          <div className="col-span-1 md:col-span-2">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Remarks</label>
            <input
              className="form-input w-full"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
            />
          </div>

          {/* Add / Cancel Benefit Buttons */}
          <div className="col-span-1 md:col-span-2 flex justify-start gap-3 mt-2">
            <button
              type="button"
              className="btn bg-success text-sm font-medium text-white hover:bg-success/90 disabled:opacity-60"
              onClick={addBenefitToHistory}
              disabled={isUpdating || isSubmitting || !isBeneficiaryActive}
            >
              {isUpdating
                ? "Updating..."
                : isSubmitting
                  ? "Saving..."
                  : editingHistoryIndex !== null
                    ? "Update Benefit"
                    : history.length > 0
                      ? "Add Another Benefit"
                      : "Add Benefit"}
            </button>
            <button
              type="button"
              onClick={() => navigate("/apps/beneficiary-tracking")}
              className="inline-flex items-center rounded-md border border-transparent bg-gray-400 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-gray-500"
            >
              Cancel
            </button>
          </div>
          {!isBeneficiaryActive && beneficiary && (
            <div className="col-span-1 md:col-span-2 mt-2">
              <p className="text-sm text-yellow-700 dark:text-yellow-300">
                Benefits can only be added for active beneficiaries. Please select an active beneficiary.
              </p>
            </div>
          )}
        </div>
      </div>
      {/* 3. Benefit History */}
      {history.length > 0 && (
        <div className="card p-6 mb-6">
          <h3 className="font-semibold mb-4">3. Benefit History</h3>
          <div className="overflow-x-auto w-full">
            <table className="w-full text-sm divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-slate-50 dark:bg-slate-800/50 text-gray-700 dark:text-gray-300 uppercase text-xs tracking-wider border-b border-gray-200 dark:border-gray-700">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold">Date</th>
                  <th className="px-4 py-3 text-left font-semibold">Benefit</th>
                  <th className="px-4 py-3 text-right font-semibold">Qty / Amt</th>
                  <th className="px-4 py-3 text-left font-semibold">Unit</th>
                  <th className="px-4 py-3 text-left font-semibold">Payment</th>
                  <th className="px-4 py-3 text-left font-semibold">Source</th>
                  <th className="px-4 py-3 text-left font-semibold">Remarks</th>
                  {id && <th className="px-4 py-3 text-center font-semibold w-24">Actions</th>}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-100 dark:bg-gray-900 dark:divide-gray-800">
                {history.map((h, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="px-4 py-3 text-gray-500 whitespace-nowrap">{h.distribution_date}</td>
                    <td className="px-4 py-3 text-gray-800 dark:text-gray-200 font-medium">{h.item_name || "-"}</td>
                    <td className="px-4 py-3 text-right text-gray-900 dark:text-gray-100 font-semibold">
                      {h.unit === "INR" ? `₹${Number(h.quantity || 0).toLocaleString("en-IN")}` : h.quantity}
                    </td>
                    <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{h.unit}</td>
                    <td className="px-4 py-3 text-gray-600 dark:text-gray-400">
                      <span className={`inline-flex items-center gap-1.5 py-0.5 px-2 rounded text-xs font-medium ${h.payment_mode === 'Cash' ? 'bg-amber-100 text-amber-800' : h.payment_mode === 'Online' ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'}`}>
                        {h.payment_mode || "-"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{h.source || "-"}</td>
                    <td className="px-4 py-3 text-gray-500 dark:text-gray-400 whitespace-normal break-words max-w-[200px]">{h.remarks || "-"}</td>
                    {id && (
                      <td className="px-4 py-3 text-center whitespace-nowrap">
                        <button
                          type="button"
                          className="me-3 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
                          onClick={() => handleEditHistoryItem(idx)}
                          title="Edit"
                        >
                          <i className="mgc_edit_line text-lg" />
                        </button>
                        <button
                          type="button"
                          className="text-red-400 hover:text-red-600 transition-colors"
                          onClick={() => handleDeleteHistoryItem(idx)}
                          title="Delete"
                        >
                          <i className="mgc_delete_line text-lg" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
};
