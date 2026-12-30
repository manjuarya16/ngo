import type { StockOut } from "@/interface/stockInterface";
import type { ViewStockUsedTabProps } from "@/interface/projectManagementInterface";
import {
  formatCurrency,
  numberValue,
} from "../../Projects/components/shared/ProjectFormComponents";
import { EmptyState } from "./ExecutionShared";

const ViewStockUsedTab = ({
  stockOut,
  totalStockValue,
}: ViewStockUsedTabProps) => {
  if (stockOut.length === 0)
    return (
      <EmptyState
        icon="mgc_box_3_line"
        text="No stock issued to this project"
      />
    );

  return (
    <div className="space-y-3">
      <div className="rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 p-4 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <i className="mgc_box_3_line text-amber-500 text-2xl" />
          <div>
            <p className="text-xs text-amber-700 dark:text-amber-300 font-medium uppercase tracking-wide">
              Total Stock Value Issued
            </p>
            <p className="text-lg font-bold text-amber-900 dark:text-amber-100">
              {formatCurrency(totalStockValue)}
            </p>
          </div>
        </div>
        <p className="text-sm text-amber-700 dark:text-amber-300">
          {stockOut.length} issue(s)
        </p>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
        <table className="w-full text-sm divide-y divide-slate-200 dark:divide-slate-700">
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
                "Remarks",
              ].map((h) => (
                <th
                  key={h}
                  className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
            {stockOut.map((s, i) => (
              <tr
                key={s.id || i}
                className="hover:bg-slate-50 dark:hover:bg-slate-800/50"
              >
                <td className="px-4 py-3 text-slate-400 text-xs">{i + 1}</td>
                <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">
                  {s.item_name || String(s.item_id)}
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  {s.qty} {s.unit || ""}
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  {s.unit_cost
                    ? `₹${numberValue(s.unit_cost).toLocaleString("en-IN")}`
                    : "—"}
                </td>
                <td className="px-4 py-3 font-semibold text-amber-700 dark:text-amber-300 whitespace-nowrap">
                  {formatCurrency(
                    numberValue(s.qty) * numberValue(s.unit_cost),
                  )}
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-slate-500">
                  {s.issue_date
                    ? new Date(s.issue_date).toLocaleDateString("en-IN")
                    : "—"}
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-slate-500">
                  {s.issued_by || "—"}
                </td>
                <td className="px-4 py-3 text-slate-400 text-xs max-w-[140px] truncate">
                  {s.remarks || "—"}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot className="bg-slate-50 dark:bg-slate-800 border-t dark:border-slate-700">
            <tr>
              <td
                colSpan={4}
                className="px-4 py-3 text-xs font-semibold text-slate-600 dark:text-slate-300"
              >
                Total
              </td>
              <td className="px-4 py-3 font-bold text-amber-700 dark:text-amber-300">
                {formatCurrency(totalStockValue)}
              </td>
              <td colSpan={3} />
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
};

export default ViewStockUsedTab;
