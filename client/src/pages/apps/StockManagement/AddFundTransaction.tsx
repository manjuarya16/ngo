import React, { FormEvent, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageBreadcrumb } from "../../../components";
import { useStockStore } from "@/store/stockStore";
import { handleErrorResponse, handleSuccessResponse } from "@/utils/swalAlert";
import { Input, Select } from "./components";
import {
  validateFundTransactionForm,
  getFirstValidationMessage,
} from "./validation";

const AddFundTransaction = () => {
  const navigate = useNavigate();
  const { ngoFunds, fetchNgoFunds, addNgoFundTransaction } = useStockStore();

  const [form, setForm] = useState({
    txn_date: new Date().toISOString().slice(0, 10),
    description: "",
    fund_source: "",
    txn_type: "Donation" as "Grant" | "Donation" | "Income" | "Expense",
    amount: "",
    reference_no: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchNgoFunds();
  }, [fetchNgoFunds]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    // Zod validation
    const validation = validateFundTransactionForm(form);
    if (!validation.isValid) {
      setErrors(validation.errors);
      handleErrorResponse(
        "Validation Error",
        "save",
        getFirstValidationMessage(validation.errors),
      );
      return;
    }

    setErrors({});
    setIsSubmitting(true);
    try {
      const success = await addNgoFundTransaction({
        txn_date: form.txn_date,
        description: form.description,
        fund_source: form.fund_source,
        txn_type: form.txn_type,
        amount: Number(form.amount),
        reference_no: form.reference_no || null,
      });

      if (success) {
        handleSuccessResponse("Fund Transaction", "added", null);
        navigate("/apps/stock-management");
      }
    } catch (error) {
      handleErrorResponse("Fund Transaction", "add", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const txnTypes = ["Donation", "Grant", "Income", "Expense"];

  return (
    <div>
      <PageBreadcrumb
        title="Add Fund Transaction"
        name="Add Fund Transaction"
        breadCrumbItems={["Apps", "Stock Management", "Add Fund Transaction"]}
      />
      <div className="mt-6">
        <div className="card p-6">
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="grid md:grid-cols-2 grid-cols-1 gap-4">
              <Input
                label={
                  <>
                    Date <span className="text-red-500">*</span>
                  </>
                }
                type="date"
                value={form.txn_date}
                required
                onChange={(v) => {
                  setForm({ ...form, txn_date: v });
                  setErrors({ ...errors, txn_date: "" });
                }}
                error={errors.txn_date}
              />

              <Input
                label={
                  <>
                    Description <span className="text-red-500">*</span>
                  </>
                }
                type="text"
                value={form.description}
                required
                placeholder="e.g. CSR Grant first installment"
                onChange={(v) => {
                  setForm({ ...form, description: v });
                  setErrors({ ...errors, description: "" });
                }}
                error={errors.description}
              />

              {/* <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Fund Source / Head <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  list="fundSourcesDatalist"
                  placeholder="e.g. Tata Trust, UNICEF, Office Rent"
                  className={`form-input w-full text-sm ${errors.fund_source ? "border-red-500 focus:border-red-500 focus:ring-red-500" : ""}`}
                  value={form.fund_source}
                  onChange={(e) => {
                    setForm({ ...form, fund_source: e.target.value });
                    setErrors({ ...errors, fund_source: "" });
                  }}
                />
                <datalist id="fundSourcesDatalist">
                  {ngoFunds?.sources?.map((s: any, idx: number) => (
                    <option key={idx} value={s.fund_source} />
                  ))}
                </datalist>
                {errors.fund_source && (
                  <p className="text-red-500 text-sm mt-1">
                    {errors.fund_source}
                  </p>
                )}
              </div> */}
               <Select
                label={
                  <>
                   Fund Source / Head <span className="text-red-500">*</span>
                  </>
                }
                value={form.fund_source}
                options={ ngoFunds?.sources?.map((s: any) => ({
                  value: s.fund_source,
                  label: s.fund_source,
                })) || []}
                onChange={(v) => {
                  setForm({ ...form, fund_source: v as any });
                  setErrors({ ...errors, fund_source: "" });
                }}
                error={errors.fund_source}
              />

              <Select
                label={
                  <>
                    Type <span className="text-red-500">*</span>
                  </>
                }
                value={form.txn_type}
                options={txnTypes}
                onChange={(v) => {
                  setForm({ ...form, txn_type: v as any });
                  setErrors({ ...errors, txn_type: "" });
                }}
                error={errors.txn_type}
              />

              <Input
                label={
                  <>
                    Amount (₹) <span className="text-red-500">*</span>
                  </>
                }
                type="number"
                value={form.amount}
                required
                placeholder="0.00"
                onChange={(v) => {
                  setForm({ ...form, amount: v });
                  setErrors({ ...errors, amount: "" });
                }}
                error={errors.amount}
              />

              <Input
                label="Reference / Invoice / Receipt No"
                type="text"
                value={form.reference_no}
                placeholder="e.g. REC-102948"
                onChange={(v) => setForm({ ...form, reference_no: v })}
              />
            </div>

            <div className="flex justify-start gap-3 mt-6">
              <button
                type="submit"
                disabled={isSubmitting}
                className="btn bg-green-500 text-white"
              >
                {isSubmitting ? "Saving..." : "Save"}
              </button>
              <button
                type="button"
                className="inline-flex items-center rounded-md border border-transparent bg-gray-400 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-gray-500"
                onClick={() => navigate("/apps/stock-management")}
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

export default AddFundTransaction;
