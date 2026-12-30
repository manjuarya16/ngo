import type { ProjectExecutionIssueStockTabProps } from "@/interface/projectManagementInterface";
import type { StockOut } from "@/interface/stockInterface";
import {
  Field,
  SelectField,
  TextAreaField,
  formatCurrency,
  numberValue,
  today,
} from "../../Projects/components/shared/ProjectFormComponents";

const IssueStockTab = ({
  stockIssue,
  stockOptions,
  budgetOptions,
  projectStockOut,
  selectedStockItem,
  isSaving,
  onChangeStockIssue,
  onIssueStock,
  onDeleteStockIssue,
}: ProjectExecutionIssueStockTabProps) => {
  const stockExpenseAmount =
    numberValue(stockIssue.qty) * numberValue(stockIssue.unit_cost);
  const totalValue = projectStockOut.reduce(
    (sum, s) => sum + numberValue(s.qty) * numberValue(s.unit_cost),
    0,
  );

  return (
    <div className="space-y-6">
      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded p-4 text-sm text-blue-800 dark:text-blue-300">
        <i className="mgc_information_line me-2" />
        Issuing stock will: <strong>(1)</strong> deduct quantity from Stock
        Management inventory, <strong>(2)</strong> automatically create a
        project expense entry (qty × unit cost), <strong>(3)</strong> update the
        utilized amount on the selected budget line.
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <SelectField
          label="Stock Item *"
          value={stockIssue.item_id}
          options={stockOptions}
          placeholder="Select stock item"
          onChange={(value) => onChangeStockIssue({ item_id: value })}
        />
        <SelectField
          label="Budget Line"
          value={stockIssue.budget_id}
          options={budgetOptions}
          placeholder="Select budget line (optional)"
          onChange={(value) => onChangeStockIssue({ budget_id: value })}
        />
        <Field
          label="Quantity *"
          type="number"
          value={stockIssue.qty}
          onChange={(value) => onChangeStockIssue({ qty: value })}
        />
        <Field
          label="Unit Cost (₹) *"
          type="number"
          value={stockIssue.unit_cost}
          onChange={(value) => onChangeStockIssue({ unit_cost: value })}
        />
        <Field
          label="Issue Date *"
          type="date"
          value={stockIssue.issue_date || today()}
          onChange={(value) => onChangeStockIssue({ issue_date: value })}
        />
        <Field
          label="Issued By"
          value={stockIssue.issued_by}
          onChange={(value) => onChangeStockIssue({ issued_by: value })}
        />
        <div className="md:col-span-3">
          <TextAreaField
            label="Remarks"
            value={stockIssue.remarks}
            onChange={(value) => onChangeStockIssue({ remarks: value })}
          />
        </div>
      </div>

      {stockIssue.item_id && stockIssue.qty && stockIssue.unit_cost && (
        <div className="bg-slate-50 dark:bg-slate-800 rounded p-4 text-sm space-y-1">
          <p className="font-medium text-slate-700 dark:text-slate-200">
            Preview:
          </p>
          <p>
            📦 Stock deducted:{" "}
            <strong>
              {stockIssue.qty} {selectedStockItem?.unit}
            </strong>{" "}
            of <strong>{selectedStockItem?.name}</strong> (remaining:{" "}
            {numberValue(selectedStockItem?.current_stock) -
              numberValue(stockIssue.qty)}{" "}
            {selectedStockItem?.unit})
          </p>
          <p>
            💰 Expense created:{" "}
            <strong>{formatCurrency(stockExpenseAmount)}</strong> (
            {stockIssue.qty} × ₹{stockIssue.unit_cost})
          </p>
          {stockIssue.budget_id && (
            <p>
              📋 Charged to:{" "}
              <strong>
                {
                  budgetOptions.find((b) => b.value === stockIssue.budget_id)
                    ?.label
                }
              </strong>
            </p>
          )}
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={onIssueStock}
          disabled={isSaving}
          className="btn bg-warning/20 text-sm font-medium text-warning hover:text-white hover:bg-warning disabled:opacity-50"
        >
          <i className="mgc_send_line me-2" />
          {isSaving ? "Issuing..." : "Issue Stock & Record Expense"}
        </button>
      </div>

      <div className="border dark:border-gray-700 rounded-lg">
        <div className="flex items-center justify-between px-5 py-4 border-b dark:border-gray-700">
          <div>
            <p className="font-medium text-sm">Stock Issued in This Project</p>
            <p className="text-xs text-slate-500 mt-0.5">
              {projectStockOut.length} issue(s) · Total:{" "}
              <span className="font-medium text-slate-700 dark:text-slate-300">
                {formatCurrency(totalValue)}
              </span>
            </p>
          </div>
        </div>

        {projectStockOut.length === 0 ? (
          <div className="py-10 text-center text-slate-400 text-sm">
            <i className="mgc_box_3_line text-3xl block mb-2" />
            No stock issued to this project yet
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full divide-y divide-gray-200 dark:divide-gray-700 text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800">
                <tr>
                  {[
                    "#",
                    "Item",
                    "Qty",
                    "Unit Cost",
                    "Total",
                    "Date",
                    "Issued By",
                    "Budget Line",
                    "Remarks",
                    "Actions",
                  ].map((h) => (
                    <th
                      key={h}
                      className="px-3 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 whitespace-nowrap"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {projectStockOut.map((s, i) => {
                  const budgetLabel = s.budget_id
                    ? budgetOptions.find((b) => b.value === String(s.budget_id))
                        ?.label || String(s.budget_id)
                    : "—";
                  const rowTotal =
                    numberValue(s.qty) * numberValue(s.unit_cost);
                  return (
                    <tr
                      key={s.id || i}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/50"
                    >
                      <td className="px-3 py-3 text-slate-400 text-xs">
                        {i + 1}
                      </td>
                      <td className="px-3 py-3 font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">
                        {s.item_name || String(s.item_id)}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        {s.qty} {s.unit || ""}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        {s.unit_cost
                          ? `₹${numberValue(s.unit_cost).toLocaleString("en-IN")}`
                          : "—"}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap font-medium">
                        {rowTotal > 0 ? formatCurrency(rowTotal) : "—"}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        {s.issue_date
                          ? new Date(s.issue_date).toLocaleDateString("en-IN")
                          : "—"}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        {s.issued_by || "—"}
                      </td>
                      <td className="px-3 py-3 text-xs text-slate-500 max-w-[140px] truncate">
                        {budgetLabel}
                      </td>
                      <td className="px-3 py-3 text-xs text-slate-500 max-w-[140px] truncate">
                        {s.remarks || "—"}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onDeleteStockIssue(s.id!)}
                          className="text-danger"
                          title="Delete"
                        >
                          <i className="mgc_delete_line text-lg" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="bg-slate-50 dark:bg-slate-800 border-t dark:border-gray-700">
                <tr>
                  <td
                    colSpan={4}
                    className="px-3 py-3 text-xs font-semibold text-slate-600 dark:text-slate-300"
                  >
                    Total
                  </td>
                  <td className="px-3 py-3 text-sm font-bold text-slate-800 dark:text-slate-200">
                    {formatCurrency(totalValue)}
                  </td>
                  <td colSpan={5} />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default IssueStockTab;
