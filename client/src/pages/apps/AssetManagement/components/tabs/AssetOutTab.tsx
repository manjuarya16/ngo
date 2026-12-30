import { useState, useEffect } from "react";
import { useAssetStore } from "@/store/assetStore";
import { handleSuccessResponse, handleErrorResponse } from "@/utils/swalAlert";
import { Pagination, EmptyState, formatDate } from "../helpers.tsx";
import { API } from "@/config";
import type { AssetItem, AssetOutRecord } from "@/interface/assetInterface";

const ITEMS_PER_PAGE = 20;

const SOURCE_OPTIONS = [
  { value: "Manual", label: "Manual Issue" },
  { value: "Project", label: "Project" },
  { value: "Donation_Out", label: "Donation Out" },
  { value: "Transfer", label: "Transfer" },
  { value: "Other", label: "Other" },
];

interface AssetOutTabProps {
  loading: boolean;
  assetItems: AssetItem[];
  assetOutRecords: AssetOutRecord[];
  assetOutPage: number;
  setAssetOutPage: (p: number) => void;
  assetOutPagination: { rows: AssetOutRecord[]; totalPages: number; startIndex: number };
  showForm: boolean;
  setShowForm: (v: boolean) => void;
}

const today = () => new Date().toISOString().slice(0, 10);

const AssetOutTab = ({
  loading,
  assetItems,
  assetOutRecords,
  assetOutPage,
  setAssetOutPage,
  assetOutPagination,
  showForm,
  setShowForm,
}: AssetOutTabProps) => {
  const { addAssetOut } = useAssetStore();
  const [users, setUsers] = useState<{ id: number; name: string }[]>([]);

  useEffect(() => {
    Promise.all([
      API.get("/user/?page=1&per_page=200"),
      API.get("/role/"),
    ]).then(([usersRes, rolesRes]) => {
      const allRoles: any[] = rolesRes.data?.data || rolesRes.data || [];
      const volunteerRoleIds = new Set(
        allRoles
          .filter((r: any) => String(r.name || "").toLowerCase().includes("volunteer"))
          .map((r: any) => Number(r.id))
      );
      const all = usersRes.data?.data?.rows || [];
      setUsers(
        all.filter((u: any) =>
          u.role_id != null &&
          !volunteerRoleIds.has(Number(u.role_id)) &&
          (u.status === true || Number(u.status) === 1)
        )
      );
    }).catch(() => {});
  }, []);

  const [form, setForm] = useState({
    item_id: "",
    qty: "",
    issue_date: today(),
    issued_to: "",
    purpose: "",
    source: "Manual",
    approved_by: "",
    remarks: "",
  });
  const [isSaving, setIsSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const activeItems = assetItems.filter((i) => i.status === "A" || i.status === "Active");
  const selectedItem = activeItems.find((i) => String(i.id) === form.item_id);

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!form.item_id) errs.item_id = "Asset item is required";
    if (!form.qty || Number(form.qty) <= 0) errs.qty = "Enter a valid quantity";
    if (selectedItem && Number(form.qty) > selectedItem.current_qty)
      errs.qty = `Only ${selectedItem.current_qty} ${selectedItem.unit} available`;
    if (!form.issued_to.trim()) errs.issued_to = "Issued To is required";
    else if (!/^[a-zA-Z\s]+$/.test(form.issued_to.trim()))
      errs.issued_to = "Issued To must contain only letters";
    if (form.purpose.trim() && !/[a-zA-Z0-9]/.test(form.purpose))
      errs.purpose = "Purpose must contain at least one letter or digit";
    if (form.remarks.trim() && !/[a-zA-Z0-9]/.test(form.remarks))
      errs.remarks = "Remarks must contain at least one letter or digit";
    return errs;
  };

  const handleSubmit = async () => {
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setErrors({});
    setIsSaving(true);
    try {
      const success = await addAssetOut({
        item_id: Number(form.item_id),
        qty: Number(form.qty),
        issue_date: form.issue_date || today(),
        issued_to: form.issued_to || null,
        purpose: form.purpose || null,
        source: form.source,
        approved_by: form.approved_by || null,
        remarks: form.remarks || null,
      });
      if (success) {
        await handleSuccessResponse("Asset Out", "recorded", null);
        setForm({ item_id: "", qty: "", issue_date: today(), issued_to: "", purpose: "", source: "Manual", approved_by: "", remarks: "" });
        setShowForm(false);
      }
    } catch (err: any) {
      const serverErrors = err?.response?.data?.errors;
      if (serverErrors) setErrors(serverErrors);
      else handleErrorResponse("Asset Out", "add", err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Issue Form */}
      {showForm && <div className="card p-5">
        <h4 className="font-semibold text-sm mb-4 flex items-center gap-2">
          <i className="mgc_arrow_up_circle_line text-warning text-lg" />
          Issue Asset Out
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Item */}
          <div>
            <label className="block text-xs font-medium mb-1">Asset Item <span className="text-danger">*</span></label>
            <select
              className={`form-select w-full text-sm ${errors.item_id ? "border-red-500" : ""}`}
              value={form.item_id}
              onChange={(e) => { setForm({ ...form, item_id: e.target.value, qty: "" }); setErrors((p) => ({ ...p, item_id: "" })); }}
            >
              <option value="">Select item</option>
              {activeItems.map((item) => (
                <option key={item.id} value={item.id}>
                  [{item.code}] {item.name} — Available: {item.current_qty} {item.unit}
                </option>
              ))}
            </select>
            {errors.item_id && <p className="text-red-500 text-xs mt-1">{errors.item_id}</p>}
            {selectedItem && (
              <p className="text-xs text-slate-500 mt-1">
                Current qty: <span className="font-medium">{selectedItem.current_qty} {selectedItem.unit}</span>
              </p>
            )}
          </div>

          {/* Qty */}
          <div>
            <label className="block text-xs font-medium mb-1">Quantity <span className="text-danger">*</span></label>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              className={`form-input w-full text-sm ${errors.qty ? "border-red-500" : ""}`}
              placeholder="0"
              value={form.qty}
              onChange={(e) => { if (/^\d*$/.test(e.target.value)) { setForm({ ...form, qty: e.target.value }); setErrors((p) => ({ ...p, qty: "" })); } }}
            />
            {errors.qty && <p className="text-red-500 text-xs mt-1">{errors.qty}</p>}
          </div>

          {/* Issue Date */}
          <div>
            <label className="block text-xs font-medium mb-1">Issue Date <span className="text-danger">*</span></label>
            <input type="date" className="form-input w-full text-sm"
              value={form.issue_date}
              onChange={(e) => setForm({ ...form, issue_date: e.target.value })} />
          </div>

          {/* Issued To */}
          <div>
            <label className="block text-xs font-medium mb-1">Issued To <span className="text-danger">*</span></label>
            <input
              className={`form-input w-full text-sm ${errors.issued_to ? "border-red-500" : ""}`}
              placeholder="Person / dept name (letters only)"
              value={form.issued_to}
              onChange={(e) => { setForm({ ...form, issued_to: e.target.value }); setErrors((p) => ({ ...p, issued_to: "" })); }}
            />
            {errors.issued_to && <p className="text-red-500 text-xs mt-1">{errors.issued_to}</p>}
          </div>

          {/* Purpose */}
          <div>
            <label className="block text-xs font-medium mb-1">Purpose</label>
            <input
              className={`form-input w-full text-sm ${errors.purpose ? "border-red-500" : ""}`}
              placeholder="e.g. Field work, Project use"
              value={form.purpose}
              onChange={(e) => { setForm({ ...form, purpose: e.target.value }); setErrors((p) => ({ ...p, purpose: "" })); }}
            />
            {errors.purpose && <p className="text-red-500 text-xs mt-1">{errors.purpose}</p>}
          </div>

          {/* Source */}
          <div>
            <label className="block text-xs font-medium mb-1">Source / Type</label>
            <select className="form-select w-full text-sm"
              value={form.source}
              onChange={(e) => setForm({ ...form, source: e.target.value })}>
              {SOURCE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>

          {/* Approved By */}
          <div>
            <label className="block text-xs font-medium mb-1">Approved By</label>
            <select
              className={`form-select w-full text-sm ${errors.approved_by ? "border-red-500" : ""}`}
              value={form.approved_by}
              onChange={(e) => { setForm({ ...form, approved_by: e.target.value }); setErrors((p) => ({ ...p, approved_by: "" })); }}
            >
              <option value="">Select user</option>
              {users.map((u) => (
                <option key={u.id} value={u.name}>{u.name}</option>
              ))}
            </select>
            {errors.approved_by && <p className="text-red-500 text-xs mt-1">{errors.approved_by}</p>}
          </div>

          {/* Remarks */}
          <div className="md:col-span-2">
            <label className="block text-xs font-medium mb-1">Remarks</label>
            <input
              className={`form-input w-full text-sm ${errors.remarks ? "border-red-500" : ""}`}
              placeholder="Optional notes"
              value={form.remarks}
              onChange={(e) => { setForm({ ...form, remarks: e.target.value }); setErrors((p) => ({ ...p, remarks: "" })); }}
            />
            {errors.remarks && <p className="text-red-500 text-xs mt-1">{errors.remarks}</p>}
          </div>
        </div>

        {/* Preview */}
        {selectedItem && form.qty && Number(form.qty) > 0 && (
          <div className="mt-4 bg-warning/10 border border-warning/30 rounded p-3 text-sm space-y-1">
            <p className="font-medium text-warning">Preview:</p>
            <p>📦 <strong>{selectedItem.name}</strong> — Issue <strong>{form.qty} {selectedItem.unit}</strong></p>
            <p>📉 Remaining after issue: <strong>{(selectedItem.current_qty - Number(form.qty)).toFixed(2)} {selectedItem.unit}</strong></p>
            <p>📋 Ledger OUT entry will be created automatically</p>
          </div>
        )}

        <div className="flex justify-end mt-4">
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isSaving}
            className="btn bg-warning/20 text-sm font-medium text-warning hover:text-white hover:bg-warning disabled:opacity-50 flex items-center gap-2"
          >
            <i className="mgc_send_line" />
            {isSaving ? "Issuing..." : "Issue Asset Out"}
          </button>
        </div>
      </div>}

      {/* Records Table */}
      <div className="card">
        <div className="px-5 py-4 border-b dark:border-gray-700">
          <p className="font-medium text-sm">Asset Out Records</p>
          <p className="text-xs text-slate-500 mt-0.5">{assetOutRecords.length} record(s)</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] divide-y divide-slate-200 dark:divide-slate-700 text-sm">
            <thead className="bg-slate-50 dark:bg-slate-900">
              <tr>
                {["Date", "Item", "Category", "Qty", "Issued To", "Purpose", "Source", "Approved By", "Remarks"].map((h) => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-700 bg-white dark:bg-slate-900">
              {assetOutPagination.rows.length ? (
                assetOutPagination.rows.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors">
                    <td className="px-4 py-4 text-sm text-slate-600">{formatDate(row.issue_date)}</td>
                    <td className="px-4 py-4 text-sm font-medium text-slate-900 dark:text-slate-100">
                      {row.item_code ? `[${row.item_code}] ` : ""}{row.item_name || "—"}
                    </td>
                    <td className="px-4 py-4 text-sm text-slate-600">{row.category_name || "—"}</td>
                    <td className="px-4 py-4 text-sm font-semibold text-slate-900 dark:text-white">{row.qty}</td>
                    <td className="px-4 py-4 text-sm text-slate-600">{row.issued_to || "—"}</td>
                    <td className="px-4 py-4 text-sm text-slate-600">{row.purpose || "—"}</td>
                    <td className="px-4 py-4 text-sm">
                      <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${
                        row.source === "Project" ? "bg-primary/20 text-primary"
                        : row.source === "Donation_Out" ? "bg-info/20 text-info"
                        : "bg-warning/20 text-warning"
                      }`}>
                        {row.source || "Manual"}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-sm text-slate-600">{row.approved_by || "—"}</td>
                    <td className="px-4 py-4 text-sm text-slate-600 max-w-[160px] truncate">{row.remarks || "—"}</td>
                  </tr>
                ))
              ) : (
                <EmptyState message="No asset out records found" icon="mgc_arrow_up_circle_line" />
              )}
            </tbody>
          </table>
        </div>
        {!loading && (
          <Pagination
            currentPage={assetOutPage}
            totalPages={assetOutPagination.totalPages}
            startIndex={assetOutPagination.startIndex}
            totalItems={assetOutRecords.length}
            itemsPerPage={ITEMS_PER_PAGE}
            onPageChange={setAssetOutPage}
          />
        )}
      </div>
    </div>
  );
};

export default AssetOutTab;
