import { FormEvent, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageBreadcrumb } from "../../../components";
import { useStockStore } from "@/store/stockStore";
import { useStockMasterStore } from "@/store/stockMasterStore";
import { detectUnit } from "@/helpers";
import type {
  StockInBatch,
  StockInLine,
  StockInSource,
  PendingDonationItem,
} from "@/interface/stockInterface";
import { handleErrorResponse, handleSuccessResponse } from "@/utils/swalAlert";
import { fmtNumber } from "./components";
import {
  validateStockInBatchForm,
  getFirstValidationMessage,
} from "./validation";

// StockIn batch form supports all three sources including Donation
const SOURCES_BATCH: StockInSource[] = ["Purchase", "Self Entry", "Donation"];

const emptyLine = (): StockInLine => ({
  item_id: "",
  qty: "",
  unit_cost: 0,
  donation_item_id: null,
  _item_code: "",
  _item_name: "",
  _unit: "",
  _available_stock: 0,
});

const emptyBatch = (): StockInBatch => ({
  source: "Purchase",
  vendor_donor_name: "",
  invoice_no: "",
  received_date: new Date().toISOString().slice(0, 10),
  remarks: "",
  payment_mode: "Cash",
  invoice_file: null,
  lines: [emptyLine()],
});

const StockInPage = () => {
  const navigate = useNavigate();
  const {
    items,
    stockIn,
    stockDonors,
    pendingDonationItems,
    ngoFunds,
    getItems,
    getStockIn,
    fetchStockDonors,
    fetchPendingDonationItems,
    addStockInBatch,
    fetchNgoFunds,
  } = useStockStore();

  const { masters, getAllMasters } = useStockMasterStore();

  const [batch, setBatch] = useState(emptyBatch());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCustomVendor, setIsCustomVendor] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const clearError = (path: string) => {
    if (errors[path]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[path];
        return next;
      });
    }
  };

  useEffect(() => {
    getItems();
    getStockIn();
    fetchStockDonors();
    fetchPendingDonationItems();
    fetchNgoFunds();
    if (!useStockMasterStore.getState().masters.length) getAllMasters();
  }, []);

  const activeItems = items.filter(
    (i) => i.status !== "Inactive" && i.status !== "I",
  );

  // Build category/type/subtype lists from stock master tree
  const masterCategories = masters.filter((m) => m.parent_id == null);
  const masterTypes = (catId: string) =>
    masters.filter((m) => m.parent_id != null && String(m.parent_id) === catId);
  const masterSubTypes = (typeId: string) =>
    masters.filter((m) => m.parent_id != null && String(m.parent_id) === typeId);

  const updateHeader = (field: keyof StockInBatch, value: string) => {
    if (field === "source") {
      setIsCustomVendor(false);
    }

    setBatch((prev) => ({
      ...prev,
      [field]: value,
      // When source changes away from Donation, clear donation links on all lines
      lines:
        field === "source" && value !== "Donation"
          ? prev.lines.map((l) => ({ ...l, donation_item_id: null }))
          : prev.lines,
    }));
  };

  const vendorNameOptions = Array.from(
    new Set(
      (batch.source === "Donation"
        ? [
          ...stockIn
            .filter((row) => row.source === "Donation")
            .map((row) => row.vendor_donor_name),
          ...stockDonors.map((donor) => donor.donor_name),
          ...pendingDonationItems.map((item) => item.donor_name),
        ]
        : stockIn
          .filter((row) => row.source !== "Donation")
          .map((row) => row.vendor_donor_name)
      )
        .map((name) => String(name || "").trim())
        .filter(Boolean),
    ),
  ).sort((a, b) => a.localeCompare(b));

  const currentVendorName = String(batch.vendor_donor_name || "").trim();
  const vendorSelectValue =
    currentVendorName && !vendorNameOptions.includes(currentVendorName)
      ? currentVendorName
      : batch.vendor_donor_name || "";

  const updateLine = (index: number, updated: Partial<StockInLine>) => {
    setBatch((prev) => ({
      ...prev,
      lines: prev.lines.map((line, i) =>
        i === index ? { ...line, ...updated } : line,
      ),
    }));
  };

  const addLine = () => {
    setBatch((prev) => ({ ...prev, lines: [...prev.lines, emptyLine()] }));
  };

  const removeLine = (index: number) => {
    if (batch.lines.length === 1) return; // always keep at least one line
    setBatch((prev) => ({
      ...prev,
      lines: prev.lines.filter((_, i) => i !== index),
    }));
  };

  const handleCatChange = (index: number, catId: string) => {
    updateLine(index, {
      _cat_id: catId, _type_id: "", _sub_id: "",
      item_id: "", _item_code: "", _item_name: "", _unit: "", _available_stock: 0,
    });
  };

  const handleTypeChange = (index: number, typeId: string) => {
    updateLine(index, {
      _type_id: typeId, _sub_id: "",
      item_id: "", _item_code: "", _item_name: "", _unit: "", _available_stock: 0,
    });
  };

  // Stock Item field: shows master sub-types; resolves to stock_items via benefit_item_id
  const handleSubTypeSelect = (index: number, subTypeId: string) => {
    const matched = activeItems.find(
      (i) => String(i.benefit_item_id) === subTypeId,
    );
    // Resolve unit: prefer explicit unit, otherwise detect from master names
    const rawUnit = matched?.unit;
    let resolvedUnit = rawUnit && rawUnit !== "Piece" && rawUnit !== "Pcs" ? rawUnit : "";
    if (!resolvedUnit) {
      const sub = masters.find((m: any) => String(m.id) === String(subTypeId));
      const type = sub ? masters.find((m: any) => Number(m.id) === Number(sub.parent_id)) : null;
      const category = type ? masters.find((m: any) => Number(m.id) === Number(type.parent_id)) : null;
      const categoryName = category?.type_name || type?.type_name || "";
      const itemName = sub?.type_name || "";
      resolvedUnit = detectUnit(categoryName, itemName);
    }

    updateLine(index, {
      _sub_id: subTypeId,
      item_id: matched ? String(matched.id) : "",
      _item_code: matched?.code || "",
      _item_name: matched?.name || "",
      _unit: resolvedUnit || "",
      _available_stock: Number(matched?.current_stock ?? 0),
    });
  };

  const handleDonationItemChange = (index: number, donationItemId: string) => {
    const selected = pendingDonationItems.find(
      (d: PendingDonationItem) => String(d.donation_item_id) === donationItemId,
    );
    updateLine(index, {
      donation_item_id: donationItemId ? Number(donationItemId) : null,
    });
    // Auto-fill vendor name from donor if not already set
    if (selected?.donor_name && !batch.vendor_donor_name) {
      setBatch((prev) => ({
        ...prev,
        vendor_donor_name: selected.donor_name,
      }));
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    // Filter out completely empty lines (where item_id is empty, qty is empty, unit_cost is 0/empty)
    const filteredLines = batch.lines.filter(
      (l) => l.item_id || l.qty || l.unit_cost,
    );
    const batchToValidate = {
      ...batch,
      lines: filteredLines.length ? filteredLines : batch.lines,
    };

    const validation = validateStockInBatchForm(batchToValidate);
    if (!validation.isValid) {
      setErrors(validation.errors);
      handleErrorResponse(
        "Stock In",
        "save",
        getFirstValidationMessage(validation.errors),
      );
      return;
    }

    if (batch.source !== "Donation") {
      const fundBalance = ngoFunds?.summary?.balance || 0;
      if (batchTotalCost > fundBalance) {
        handleErrorResponse(
          "Insufficient Funds",
          "save",
          `Total cost (₹${fmtNumber(batchTotalCost)}) exceeds available NGO fund balance (₹${fmtNumber(fundBalance)}).`,
        );
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const payload: StockInBatch = {
        ...batch,
        source: (batch.source === "Self Purchase" || batch.source === "Self Entry") ? "Purchase" : batch.source,
        lines: filteredLines.filter((l) => l.item_id && Number(l.qty) > 0),
      };
      const ok = await addStockInBatch(payload);
      if (ok) {
        handleSuccessResponse("Stock", "received", null);
        navigate("/apps/stock-management");
      }
    } catch (error) {
      handleErrorResponse("Stock In", "save", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const totalLines = batch.lines.filter(
    (l) => l.item_id && Number(l.qty) > 0,
  ).length;

  const batchTotalCost = batch.lines.reduce((sum, line) => {
    const qty = Number(line.qty) || 0;
    const unitCost = Number(line.unit_cost) || 0;
    return sum + qty * unitCost;
  }, 0);

  return (
    <div>
      <PageBreadcrumb
        title="Receive Stock"
        name="Receive Stock"
        breadCrumbItems={["Apps", "Stock Management", "Receive Stock"]}
      />

      <div className="mt-6">
        <div className="card p-6">
          <form onSubmit={handleSubmit}>
            {/* ── Receipt Header ── */}
            <div className="mb-6">
              <h3 className="text-lg font-semibold mb-4">1. Receipt Details</h3>
              <div className="grid md:grid-cols-2 grid-cols-1 gap-4">
                <div>
                  <label className="form-label">Source *</label>
                  <select
                    className={`form-select ${errors.source ? "border-red-500 focus:border-red-500 focus:ring-red-500" : ""}`}
                    value={batch.source}
                    onChange={(e) => {
                      updateHeader("source", e.target.value);
                      clearError("source");
                    }}
                  >
                    {SOURCES_BATCH.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  {errors.source && (
                    <p className="text-red-500 text-sm mt-1">{errors.source}</p>
                  )}
                </div>

                <div>
                  <label className="form-label">Received Date *</label>
                  <input
                    type="date"
                    className={`form-input ${errors.received_date ? "border-red-500 focus:border-red-500 focus:ring-red-500" : ""}`}
                    value={batch.received_date}
                    onChange={(e) => {
                      updateHeader("received_date", e.target.value);
                      clearError("received_date");
                    }}
                  />
                  {errors.received_date && (
                    <p className="text-red-500 text-sm mt-1">
                      {errors.received_date}
                    </p>
                  )}
                </div>

                <div>
                  <label className="form-label">Vendor Name *</label>
                  <select
                    className={`form-select ${errors.vendor_donor_name ? "border-red-500 focus:border-red-500 focus:ring-red-500" : ""}`}
                    value={isCustomVendor ? "__custom" : vendorSelectValue}
                    onChange={(e) => {
                      if (e.target.value === "__custom") {
                        setIsCustomVendor(true);
                        updateHeader("vendor_donor_name", "");
                        return;
                      }
                      setIsCustomVendor(false);
                      updateHeader("vendor_donor_name", e.target.value);
                      clearError("vendor_donor_name");
                    }}
                  >
                    <option value="">Select vendor</option>
                    {currentVendorName &&
                      !vendorNameOptions.includes(currentVendorName) &&
                      !isCustomVendor && (
                        <option value={currentVendorName}>
                          {currentVendorName}
                        </option>
                      )}
                    {vendorNameOptions.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                    <option value="__custom">Other / New</option>
                  </select>
                  {errors.vendor_donor_name && (
                    <p className="text-red-500 text-sm mt-1">
                      {errors.vendor_donor_name}
                    </p>
                  )}
                  {isCustomVendor && (
                    <input
                      type="text"
                      className={`form-input mt-2 ${errors.vendor_donor_name ? "border-red-500 focus:border-red-500 focus:ring-red-500" : ""}`}
                      placeholder={
                        batch.source === "Donation"
                          ? "Donor name"
                          : "Vendor name"
                      }
                      value={batch.vendor_donor_name || ""}
                      onChange={(e) => {
                        updateHeader("vendor_donor_name", e.target.value);
                      }}
                    />
                  )}
                </div>
              </div>

              {batch.source !== "Donation" && (
                <div className="mb-4 p-4 rounded border border-slate-200 bg-slate-50 dark:bg-slate-800/50 dark:border-slate-700 text-slate-700 dark:text-slate-200">
                  <p className="text-sm">
                    This purchase receipt will be recorded as an NGO expense and
                    reduce the fund balance.
                  </p>
                </div>
              )}

              <div>
                <label className="form-label">Invoice / Reference No</label>
                <input
                  type="text"
                  className="form-input"
                  value={batch.invoice_no || ""}
                  onChange={(e) => updateHeader("invoice_no", e.target.value)}
                />
              </div>

              <div>
                <label className="form-label">Payment Mode</label>
                <select
                  className="form-select w-full"
                  value={batch.payment_mode || "Cash"}
                  onChange={(e) => updateHeader("payment_mode", e.target.value)}
                >
                  <option value="Cash">Cash</option>
                  <option value="Online">Online</option>
                </select>
              </div>

              <div>
                <label className="form-label">Upload Invoice</label>
                <input
                  type="file"
                  className="form-input w-full"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onloadend = () => {
                        updateHeader("invoice_file", reader.result as string);
                      };
                      reader.readAsDataURL(file);
                    }
                  }}
                />
              </div>

              <div className="md:col-span-2">
                <label className="form-label">Remarks</label>
                <textarea
                  className="form-input"
                  rows={2}
                  value={batch.remarks || ""}
                  onChange={(e) => updateHeader("remarks", e.target.value)}
                />
              </div>
            </div>

            {/* ── Line Items ── */}
            <div className="mb-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold">2. Items Received</h3>
                <button
                  type="button"
                  onClick={addLine}
                  className="btn btn-sm bg-blue-500 text-white hover:bg-blue-600"
                >
                  + Add Item Line
                </button>
              </div>

              <div className="overflow-x-hidden">
                <table className="w-full table-fixed text-sm">
                  <colgroup>
                    <col className="w-[420px]" />
                    <col className="w-24" />
                    <col className="w-28" />
                    <col className="w-32" />
                    <col className="w-20" />
                  </colgroup>
                  <thead>
                    <tr className="border-b bg-gray-50">
                      <th className="text-left p-2 whitespace-nowrap">
                        Stock Item *
                      </th>
                      <th className="text-left p-2 whitespace-nowrap">Qty *</th>
                      <th className="text-left p-2 whitespace-nowrap">
                        Unit Cost ₹
                      </th>
                      <th className="text-left p-2 whitespace-nowrap">
                        Total ₹
                      </th>
                      {/* Link Donation Item column removed to simplify the table */}
                      <th className="text-center p-2 whitespace-nowrap">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {batch.lines.map((line, idx) => (
                      <tr key={idx} className="border-b hover:bg-gray-50">
                        <td className="p-2 whitespace-nowrap">
                          {/* Category */}
                          <select
                            className="form-select form-select-sm max-w-full mb-1"
                            value={line._cat_id || ""}
                            onChange={(e) => handleCatChange(idx, e.target.value)}
                          >
                            <option value="">Select category</option>
                            {masterCategories.map((c) => (
                              <option key={c.id} value={String(c.id)}>{c.type_name}</option>
                            ))}
                          </select>
                          {/* Type */}
                          <select
                            className="form-select form-select-sm max-w-full mb-1"
                            value={line._type_id || ""}
                            disabled={!line._cat_id}
                            onChange={(e) => handleTypeChange(idx, e.target.value)}
                          >
                            <option value="">Select type</option>
                            {masterTypes(line._cat_id || "").map((t) => (
                              <option key={t.id} value={String(t.id)}>{t.type_name}</option>
                            ))}
                          </select>
                          {/* Stock Item — master sub-types, resolves to stock_items via benefit_item_id */}
                          <select
                            className={`form-select form-select-sm max-w-full ${errors[`lines.${idx}.item_id`] ? "border-red-500" : ""}`}
                            value={line._sub_id || ""}
                            disabled={!line._type_id}
                            onChange={(e) => {
                              handleSubTypeSelect(idx, e.target.value);
                              clearError(`lines.${idx}.item_id`);
                            }}
                          >
                            <option value="">Select item</option>
                            {masterSubTypes(line._type_id || "").map((s) => (
                              <option key={s.id} value={String(s.id)}>{s.type_name}</option>
                            ))}
                          </select>
                          {errors[`lines.${idx}.item_id`] && (
                            <p className="text-red-500 text-xs mt-1">{errors[`lines.${idx}.item_id`]}</p>
                          )}
                        </td>
                        <td className="p-2 whitespace-nowrap">
                          <input
                            type="number"
                            className={`form-input form-input-sm ${errors[`lines.${idx}.qty`] ? "border-red-500 focus:border-red-500 focus:ring-red-500" : ""}`}
                            placeholder="0"
                            value={line.qty}
                            onChange={(e) => {
                              updateLine(idx, { qty: e.target.value });
                              clearError(`lines.${idx}.qty`);
                            }}
                          />
                          {errors[`lines.${idx}.qty`] && (
                            <p className="text-red-500 text-xs mt-1">
                              {errors[`lines.${idx}.qty`]}
                            </p>
                          )}
                        </td>
                        <td className="p-2 whitespace-nowrap">
                          <input
                            type="number"
                            className={`form-input form-input-sm w-full ${errors[`lines.${idx}.unit_cost`] ? "border-red-500 focus:border-red-500 focus:ring-red-500" : ""}`}
                            placeholder="0"
                            value={line.unit_cost}
                            onChange={(e) => {
                              updateLine(idx, { unit_cost: e.target.value });
                              clearError(`lines.${idx}.unit_cost`);
                            }}
                          />
                          {errors[`lines.${idx}.unit_cost`] && (
                            <p className="text-red-500 text-xs mt-1">
                              {errors[`lines.${idx}.unit_cost`]}
                            </p>
                          )}
                        </td>
                        <td className="p-2 text-right text-sm font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          Rs.{" "}
                          {fmtNumber(
                            (Number(line.qty) || 0) *
                            (Number(line.unit_cost) || 0),
                          )}
                        </td>
                        {/* donation_item linking removed from table rows */}
                        <td className="p-2 text-center">
                          <button
                            type="button"
                            onClick={() => removeLine(idx)}
                            disabled={batch.lines.length === 1}
                            className="text-danger disabled:opacity-30"
                            title="Remove line"
                          >
                            ×
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {errors.lines && (
              <div className="mb-6 p-3 bg-red-50 text-red-500 rounded border border-red-200">
                {errors.lines}
              </div>
            )}

            {totalLines > 0 && (
              <div className="mb-6 p-3 rounded text-blue-700 bg-blue-50">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <span>
                    {totalLines} valid line{totalLines > 1 ? "s" : ""} will be
                    received
                  </span>
                  <span className="font-semibold">
                    Batch Total Cost: ₹{fmtNumber(batchTotalCost)}
                  </span>
                </div>
              </div>
            )}

            {/* ── Actions ── */}
            <div className="flex gap-2 justify-end">
              <button
                type="submit"
                disabled={isSubmitting}
                className="btn bg-success text-white"
              >
                {isSubmitting
                  ? "Receiving..."
                  : `Receive ${totalLines} Item${totalLines !== 1 ? "s" : ""}`}
              </button>
              <button
                type="button"
                onClick={() => navigate("/apps/stock-management")}
                className="btn bg-gray-200 text-gray-700"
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

export default StockInPage;
