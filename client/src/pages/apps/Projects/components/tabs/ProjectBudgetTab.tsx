import { useEffect, useRef, useState } from "react";
import type {
  ProjectExpense,
  ProjectBudgetTabProps,
  ExpenseFormProps,
} from "@/interface/projectManagementInterface";
import {
  AddRowButton,
  DeleteIconButton,
  SelectField,
  formatCurrency,
  numberValue,
  today,
} from "../shared/ProjectFormComponents";
import { showConfirmDialog } from "@/utils/swalAlert";

const PAYMENT_MODES = [
  { label: "Bank Transfer", value: "Bank Transfer" },
  { label: "Cash", value: "Cash" },
  { label: "Cheque", value: "Cheque" },
  { label: "UPI", value: "UPI" },
  { label: "DD", value: "DD" },
  { label: "Online", value: "Online" },
  { label: "Other", value: "Other" },
];

const APPROVED_BY_OPTIONS = [
  { label: "Programme Manager", value: "Programme Manager" },
  { label: "Finance Officer", value: "Finance Officer" },
  { label: "Director", value: "Director" },
];

const FUND_SOURCE_OPTIONS = [
  { label: "Project Reserved Fund", value: "Project Reserved Fund" },
  { label: "General Fund", value: "General Fund" },
];

const emptyExpense = (): ProjectExpense => ({
  expense_date: today(),
  amount: "",
  fund_source: "Project Reserved Fund",
});

const validateText = (val: string): string | null => {
  if (!val || !val.trim()) return "This field is required";
  if (!/^[a-zA-Z]/.test(val.trimStart())) return "Description must start with a letter (no leading space, number, or special character)";
  return null;
};

const validateAmount = (val: string | number | undefined): string | null => {
  if (val === undefined || val === "") return "Amount is required";
  const n = Number(val);
  if (isNaN(n)) return "Amount must be a valid number";
  if (n < 1) return "Amount must be at least ₹1";
  return null;
};

/* ─── Expense inline form ─── */
const ExpenseForm = ({
  draft,
  expenseCategoryOptions,
  fileRef,
  onFileChange,
  onChange,
  onConfirm,
  onCancel,
  label,
  confirmLabel,
  errors = {},
  rowIndex = 0,
}: ExpenseFormProps) => {
  const [descError, setDescError] = useState<string | null>(null);
  const [amountError, setAmountError] = useState<string | null>(null);
  const [paidToError, setPaidToError] = useState<string | null>(null);

  const canConfirm =
    !!draft.expense_category &&
    !validateAmount(draft.amount) &&
    !validateText(draft.description || "") &&
    !descError && !amountError;

  return (
  <div className="border rounded-lg p-4 dark:border-gray-700 bg-slate-50 dark:bg-slate-800/40">
    <div className="flex justify-between items-center mb-4">
      <h4 className="text-sm font-semibold text-slate-600 dark:text-slate-300">{label}</h4>
      <button type="button" onClick={onCancel} className="text-danger hover:opacity-80">
        <i className="mgc_close_line text-lg" />
      </button>
    </div>
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div>
        <label className="block text-xs font-medium mb-1">Expense Category <span className="text-danger">*</span></label>
        <select
          className={`form-select w-full${errors[`expenses[${rowIndex}].expense_category`] ? " border-red-500" : ""}`}
          value={draft.expense_category ?? ""}
          onChange={(e) => onChange({ expense_category: e.target.value })}
        >
          <option value="">Select category</option>
          {expenseCategoryOptions.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
        {errors[`expenses[${rowIndex}].expense_category`] && (
          <p className="text-red-500 text-xs mt-1">{errors[`expenses[${rowIndex}].expense_category`]}</p>
        )}
      </div>
      <div>
        <label className="block text-xs font-medium mb-1">Description <span className="text-danger">*</span></label>
        <input
          className={`form-input w-full${descError || errors[`expenses[${rowIndex}].description`] ? " border-red-500" : ""}`}
          placeholder="What was this expense for?"
          value={draft.description || ""}
          onChange={(e) => {
            onChange({ description: e.target.value });
            setDescError(validateText(e.target.value));
          }}
          onBlur={(e) => setDescError(validateText(e.target.value))}
        />
        {(descError || errors[`expenses[${rowIndex}].description`]) && (
          <p className="text-red-500 text-xs mt-1">{descError || errors[`expenses[${rowIndex}].description`]}</p>
        )}
      </div>
      <div>
        <label className="block text-xs font-medium mb-1">Amount (₹) <span className="text-danger">*</span></label>
        <input
          type="number"
          min="1"
          step="0.01"
          className={`form-input w-full${amountError || errors[`expenses[${rowIndex}].amount`] ? " border-red-500" : ""}`}
          placeholder="0.00"
          value={draft.amount ?? ""}
          onChange={(e) => {
            onChange({ amount: e.target.value });
            setAmountError(validateAmount(e.target.value));
          }}
          onBlur={(e) => setAmountError(validateAmount(e.target.value))}
        />
        {(amountError || errors[`expenses[${rowIndex}].amount`]) && (
          <p className="text-red-500 text-xs mt-1">{amountError || errors[`expenses[${rowIndex}].amount`]}</p>
        )}
      </div>
      <div>
        <label className="block text-xs font-medium mb-1">Date of Expense <span className="text-danger">*</span></label>
        <input
          type="date"
          className={`form-input w-full${errors[`expenses[${rowIndex}].expense_date`] ? " border-red-500" : ""}`}
          value={draft.expense_date || today()}
          onChange={(e) => onChange({ expense_date: e.target.value })}
        />
        {errors[`expenses[${rowIndex}].expense_date`] && (
          <p className="text-red-500 text-xs mt-1">{errors[`expenses[${rowIndex}].expense_date`]}</p>
        )}
      </div>
      <div>
        <label className="block text-xs font-medium mb-1">Paid to / Vendor</label>
        <input
          className={`form-input w-full${paidToError ? " border-red-500" : ""}`}
          placeholder="Payee name"
          value={draft.paid_to || ""}
          onChange={(e) => {
            onChange({ paid_to: e.target.value });
            if (e.target.value) setPaidToError(validateText(e.target.value));
            else setPaidToError(null);
          }}
          onBlur={(e) => {
            if (e.target.value) setPaidToError(validateText(e.target.value));
            else setPaidToError(null);
          }}
        />
        {paidToError && <p className="text-red-500 text-xs mt-1">{paidToError}</p>}
      </div>
      <SelectField
        label="Fund Source"
        value={draft.fund_source || "Project Reserved Fund"}
        options={FUND_SOURCE_OPTIONS}
        placeholder="Select fund source"
        onChange={(value) => onChange({ fund_source: value })}
      />
      <SelectField
        label="Payment Mode"
        value={draft.payment_mode}
        options={PAYMENT_MODES}
        placeholder="Select mode"
        onChange={(value) => onChange({ payment_mode: value })}
      />
      <div>
        <label className="block text-xs font-medium mb-1">Invoice / Receipt No.</label>
        <input
          className="form-input w-full"
          placeholder="Invoice or receipt reference"
          value={draft.invoice_no || ""}
          onChange={(e) => onChange({ invoice_no: e.target.value })}
        />
      </div>
      <SelectField
        label="Approved By"
        value={draft.approved_by}
        options={APPROVED_BY_OPTIONS}
        placeholder="Select approver"
        onChange={(value) => onChange({ approved_by: value })}
      />
      <div>
        <label className="block text-xs font-medium mb-1">Attach Receipt</label>
        <input
          ref={fileRef}
          type="file"
          accept="image/*,.pdf,.doc,.docx"
          className="hidden"
          onChange={(e) => {
            const selectedFile = e.target.files?.[0];
            if (selectedFile) onFileChange(selectedFile);
          }}
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="btn bg-primary/10 text-primary text-sm hover:bg-primary hover:text-white w-full flex items-center justify-center gap-2"
        >
          <i className="mgc_upload_2_line" />
          {draft.receipt_path ? draft.receipt_path : "Choose file"}
        </button>
      </div>
      <div className="md:col-span-3">
        <label className="block text-xs font-medium mb-1">Notes</label>
        <textarea
          className="form-input w-full"
          rows={2}
          placeholder="Any additional details about this expense"
          value={draft.notes || ""}
          onChange={(e) => onChange({ notes: e.target.value })}
        />
      </div>
    </div>
    <div className="flex justify-end mt-4 gap-2">
      <button
        type="button"
        onClick={onCancel}
        className="btn bg-slate-100 text-slate-600 hover:bg-slate-200 text-sm dark:bg-slate-700 dark:text-slate-300"
      >
        Cancel
      </button>
      <button
        type="button"
        onClick={onConfirm}
        disabled={!canConfirm}
        className="btn bg-primary/20 text-primary hover:bg-primary hover:text-white text-sm disabled:opacity-40"
      >
        <i className="mgc_check_line me-2" />
        {confirmLabel || "Confirm Expense"}
      </button>
    </div>
  </div>
  );
};

/* ─── Main component ─── */
const ProjectBudgetTab = ({
  expenses,
  expenseCategories,
  errors = {},
  onAddExpense,
  onUpdateExpense,
  onDeleteExpense,
}: ProjectBudgetTabProps) => {
  const [addDraft, setAddDraft] = useState<ProjectExpense | null>(null);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editDraft, setEditDraft] = useState<ProjectExpense | null>(null);

  const addFormRef = useRef<HTMLDivElement | null>(null);
  const editFormRef = useRef<HTMLDivElement | null>(null);
  const addFileRef = useRef<HTMLInputElement>(null);
  const editFileRef = useRef<HTMLInputElement>(null);

  const expenseCategoryOptions = expenseCategories.map((item) => ({
    label: item.name,
    value: item.name,
  }));

  const normalExpenses = expenses.filter((e) => e.payment_mode !== "Stock");
  const totalUtilized = normalExpenses.reduce((sum, e) => sum + numberValue(e.amount), 0);

  // Only show amount errors for rows that still have invalid amounts
  const activeErrors = Object.entries(errors).filter(([key]) => {
    const match = key.match(/^expenses\[(\d+)\]\.amount$/);
    if (!match) return true;
    const idx = parseInt(match[1]);
    const expense = expenses[idx];
    if (!expense) return true;
    // Suppress the error if the expense now has a valid positive amount
    const amtNum = Number(expense.amount);
    return !expense.amount || isNaN(amtNum) || amtNum <= 0;
  });
  const errorList = activeErrors.map(([, v]) => v);

  const handleFile = (file: File, onChange: (patch: Partial<ProjectExpense>) => void) => {
    const reader = new FileReader();
    reader.onload = (e) =>
      onChange({ receipt_file: e.target?.result as string, receipt_path: file.name });
    reader.readAsDataURL(file);
  };

  const handleConfirmAdd = () => {
    if (!addDraft?.expense_category || validateAmount(addDraft?.amount) || validateText(addDraft?.description || "")) return;
    onAddExpense(addDraft);
    setAddDraft(null);
  };

  const handleConfirmEdit = () => {
    if (editingIndex === null || !editDraft || validateAmount(editDraft?.amount) || validateText(editDraft?.description || "")) return;
    onUpdateExpense(editingIndex, editDraft);
    setEditingIndex(null);
    setEditDraft(null);
  };

  const handleDeleteExpense = async (index: number) => {
    const result = await showConfirmDialog("Delete Expense?", "Are you sure you want to delete this expense?");
    if (result.isConfirmed) onDeleteExpense(index);
  };

  useEffect(() => {
    if (addDraft && addFormRef.current) {
      addFormRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [addDraft]);

  useEffect(() => {
    if (editingIndex !== null && editFormRef.current) {
      editFormRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [editingIndex]);

  return (
    <div className="card p-6 space-y-4">
      {errorList.length > 0 && (
        <div className="rounded-lg border border-red-200 bg-red-50 dark:bg-red-900/20 dark:border-red-800 p-3">
          <p className="text-sm font-medium text-red-700 dark:text-red-400 mb-1">Please fix the following errors:</p>
          <ul className="list-disc list-inside space-y-0.5">
            {errorList.map((msg, i) => (
              <li key={i} className="text-xs text-red-600 dark:text-red-400">{msg}</li>
            ))}
          </ul>
        </div>
      )}
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h3 className="font-semibold text-slate-900 dark:text-white">Expense</h3>
          <p className="text-sm text-slate-500 mt-1">
            Total spent: {formatCurrency(totalUtilized)}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setAddDraft(emptyExpense());
            setEditingIndex(null);
          }}
          className="btn bg-blue-600 text-white"
        >
          <i className="mgc_add_circle_line me-3" /> Add Expense
        </button>
      </div>

      {/* Empty state */}
      {normalExpenses.length === 0 && !addDraft && (
        <div className="border border-dashed rounded p-8 text-center text-slate-500 dark:border-slate-700">
          <i className="mgc_bill_line text-4xl block mb-2" />
          No expenses added yet
        </div>
      )}

      {/* Saved expenses listing */}
      {normalExpenses.length > 0 && (
        <div className="overflow-x-auto border rounded-lg dark:border-slate-700">
          <table className="w-full divide-y divide-slate-200 dark:divide-slate-700 text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800">
              <tr>
                {["#", "Category", "Fund Source", "Description", "Amount", "Date", "Paid To", "Payment Mode", "Invoice No", "Approved By", "Actions"].map((h) => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-300">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
              {normalExpenses.map((expense, index) => {
                // Find original index to pass to handlers
                const originalIndex = expenses.findIndex(e => e === expense);

                return (
                  <tr key={expense.expense_id || expense.id || originalIndex} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition">
                    <td className="px-4 py-3 text-slate-500">{index + 1}</td>
                    <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-100">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded bg-warning/10 flex items-center justify-center shrink-0">
                          <i className="mgc_bill_line text-warning text-xs" />
                        </div>
                        <span>{expense.expense_category || "—"}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                        expense.fund_source === "General Fund"
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800"
                          : "bg-purple-50 text-purple-700 border border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800"
                      }`}>
                        <i className={`text-xs ${expense.fund_source === "General Fund" ? "mgc_bank_card_line" : "mgc_projector_2_line"}`} />
                        {expense.fund_source || "Project Reserved Fund"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300 truncate max-w-[150px]" title={expense.description || ""}>
                      {expense.description || "—"}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">
                      {formatCurrency(numberValue(expense.amount))}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{expense.expense_date || "—"}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{expense.paid_to || "—"}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex px-2 py-0.5 rounded text-xs font-medium bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-300">
                        {expense.payment_mode || "—"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{expense.invoice_no || "—"}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{expense.approved_by || "—"}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => { setEditingIndex(originalIndex); setEditDraft({ ...expense }); setAddDraft(null); }}
                          className="w-8 h-8 flex items-center justify-center rounded hover:bg-primary/10 text-primary transition"
                          title="Edit"
                        >
                          <i className="mgc_edit_line text-base" />
                        </button>
                        <DeleteIconButton onClick={() => handleDeleteExpense(originalIndex)} />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Edit expense form */}
      {editingIndex !== null && editDraft && (
        <div ref={editFormRef} className="mt-4">
          <ExpenseForm
            draft={editDraft}
            expenseCategoryOptions={expenseCategoryOptions}
            fileRef={editFileRef}
            onFileChange={(file) =>
              handleFile(file, (patch) => setEditDraft((prev) => ({ ...prev!, ...patch })))
            }
            onChange={(patch) => setEditDraft((prev) => ({ ...prev!, ...patch }))}
            onConfirm={handleConfirmEdit}
            onCancel={() => { setEditingIndex(null); setEditDraft(null); }}
            label={`Edit Expense #${editingIndex + 1}`}
            confirmLabel="Update Expense"
            errors={errors}
            rowIndex={editingIndex}
          />
        </div>
      )}

      {/* Add new expense form */}
      {addDraft && (
        <div ref={addFormRef}>
          <ExpenseForm
            draft={addDraft}
            expenseCategoryOptions={expenseCategoryOptions}
            fileRef={addFileRef}
            onFileChange={(file) =>
              handleFile(file, (patch) => setAddDraft((prev) => ({ ...prev!, ...patch })))
            }
            onChange={(patch) => setAddDraft((prev) => ({ ...prev!, ...patch }))}
            onConfirm={handleConfirmAdd}
            onCancel={() => setAddDraft(null)}
            label={`New Expense #${normalExpenses.length + 1}`}
            errors={errors}
            rowIndex={expenses.length}
          />
        </div>
      )}
    </div>
  );
};

export default ProjectBudgetTab;
