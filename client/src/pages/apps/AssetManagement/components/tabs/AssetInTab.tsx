import { Pagination, EmptyState, formatDate, formatCurrency } from "../helpers.tsx";
import type { AssetInRecord } from "@/interface/assetInterface";

const fmtNumber = (value: number | string | null | undefined): string => {
  if (value == null || value === "") return "0";
  const num = Number(value);
  return Number.isNaN(num) ? "0" : num.toLocaleString("en-IN");
};

const ITEMS_PER_PAGE = 20;

interface AssetInTabProps {
  records: AssetInRecord[];
}

const handleViewInvoice = (e: React.MouseEvent, base64: string) => {
  e.preventDefault();
  try {
    const parts = base64.split(';base64,');
    if (parts.length !== 2) return;
    const contentType = parts[0].split(':')[1];
    const raw = window.atob(parts[1]);
    const rawLength = raw.length;
    const uInt8Array = new Uint8Array(rawLength);
    for (let i = 0; i < rawLength; ++i) {
      uInt8Array[i] = raw.charCodeAt(i);
    }
    const blob = new Blob([uInt8Array], { type: contentType });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
  } catch (err) {
    console.error("Failed to open invoice", err);
  }
};

const AssetInTab = ({ records }: AssetInTabProps) => (
  <div className="card">
    <div className="overflow-x-auto">
      <table className="w-full min-w-[980px] divide-y divide-slate-200 dark:divide-slate-700 text-sm">
        <thead className="bg-slate-50 dark:bg-slate-900">
          <tr>
            {["Date", "Item", "Category", "Qty", "Source", "Payment Mode", "Vendor/Donor", "Invoice No", "Unit Cost", "Total Cost", "Remarks"].map((h) => (
              <th key={h} className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 dark:divide-slate-700 bg-white dark:bg-slate-900">
          {records.length ? (
            records.map((row) => (
              <tr key={row.id} className="hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors">
                <td className="px-4 py-4 text-sm text-slate-600 dark:text-slate-300">{formatDate(row.received_date)}</td>
                <td className="px-4 py-4 text-sm text-slate-900 dark:text-slate-100 font-medium">{row.item_code ? `[${row.item_code}] ` : ""}{row.item_name || "—"}</td>
                <td className="px-4 py-4 text-sm text-slate-600 dark:text-slate-300">{row.category_name || "—"}</td>
                <td className="px-4 py-4 text-sm font-semibold text-slate-900 dark:text-white">{fmtNumber(row.qty)}</td>
                <td className="px-4 py-4 text-sm">
                  <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${row.source === "Donation" ? "bg-info/20 text-info" : row.source === "Purchase" ? "bg-primary/20 text-primary" : "bg-warning/20 text-warning"}`}>
                    {row.source}
                  </span>
                </td>
                <td className="px-4 py-4 text-sm">
                  {row.payment_mode ? (
                    <span className={`inline-flex items-center gap-1.5 py-1 px-2 rounded text-xs font-medium ${row.payment_mode === 'Cash' ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'}`}>
                      {row.payment_mode}
                    </span>
                  ) : "—"}
                </td>
                <td className="px-4 py-4 text-sm text-slate-600 dark:text-slate-300">{row.vendor_donor_name || "—"}</td>
                <td className="px-4 py-4 text-sm text-slate-600 dark:text-slate-300">
                  {row.invoice_file ? (
                    <a
                      href="#"
                      onClick={(e) => handleViewInvoice(e, row.invoice_file!)}
                      className="text-blue-500 hover:underline"
                      title="View Invoice"
                    >
                      {row.invoice_no || "View Invoice"}
                    </a>
                  ) : (
                    row.invoice_no || "—"
                  )}
                </td>
                <td className="px-4 py-4 text-sm text-slate-600 dark:text-slate-300">{formatCurrency(row.unit_cost)}</td>
                <td className="px-4 py-4 text-sm font-semibold text-slate-900 dark:text-white">{formatCurrency(row.total_cost)}</td>
                <td className="px-4 py-4 text-sm text-slate-600 dark:text-slate-300">{row.remarks || "—"}</td>
              </tr>
            ))
          ) : (
            <EmptyState message="No incoming assets recorded" icon="mgc_arrow_down_circle_line" />
          )}
        </tbody>
      </table>
    </div>
  </div>
);

export default AssetInTab;
