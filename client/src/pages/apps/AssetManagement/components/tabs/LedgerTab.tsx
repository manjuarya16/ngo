import { Pagination, EmptyState, formatDate } from "../helpers.tsx";
import type { AssetItem, AssetLedgerEntry } from "@/interface/assetInterface";

const fmtNumber = (value: number | string | null | undefined): string => {
  if (value == null || value === "") return "0";
  const num = Number(value);
  return Number.isNaN(num) ? "0" : num.toLocaleString("en-IN");
};

const ITEMS_PER_PAGE = 20;

interface LedgerTabProps {
  loading: boolean;
  assetItems: AssetItem[];
  assetLedger: AssetLedgerEntry[];
  filteredLedger: AssetLedgerEntry[];
  ledgerItemId: string;
  setLedgerItemId: (v: string) => void;
  ledgerPage: number;
  setLedgerPage: (p: number) => void;
  ledgerPagination: { rows: AssetLedgerEntry[]; totalPages: number; startIndex: number };
}

const LedgerTab = ({ loading, assetItems, filteredLedger, ledgerItemId, setLedgerItemId, ledgerPage, setLedgerPage, ledgerPagination }: LedgerTabProps) => (
  <>

    <div className="card">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[980px] divide-y divide-slate-200 dark:divide-slate-700 text-sm">
          <thead className="bg-slate-50 dark:bg-slate-900">
            <tr>
              {["Date/Time", "Item", "Type", "Qty", "Balance After", "Remarks"].map((h) => (
                <th key={h} className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-700 bg-white dark:bg-slate-900">
            {ledgerPagination.rows.length ? (
              ledgerPagination.rows.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors">
                  <td className="px-4 py-4 text-sm text-slate-600 dark:text-slate-300">{formatDate(row.txn_datetime)}</td>
                  <td className="px-4 py-4 text-sm text-slate-900 dark:text-slate-100 font-medium">{row.item_code ? `[${row.item_code}] ` : ""}{row.item_name || "—"}</td>
                  <td className="px-4 py-4 text-sm">
                    <span className={`inline-block px-2 py-0.5 rounded text-xs font-semibold ${row.txn_type === "IN" ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"}`}>
                      {row.txn_type}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-sm font-semibold text-slate-900 dark:text-white">{fmtNumber(row.qty)}</td>
                  <td className="px-4 py-4 text-sm font-semibold text-slate-900 dark:text-white">{fmtNumber(row.balance_after)}</td>
                  <td className="px-4 py-4 text-sm text-slate-600 dark:text-slate-300">{row.remarks || "—"}</td>
                </tr>
              ))
            ) : (
              <EmptyState message="No transactions found" icon="mgc_file_check_line" />
            )}
          </tbody>
        </table>
      </div>
      {!loading && (
        <Pagination currentPage={ledgerPage} totalPages={ledgerPagination.totalPages} startIndex={ledgerPagination.startIndex} totalItems={filteredLedger.length} itemsPerPage={ITEMS_PER_PAGE} onPageChange={setLedgerPage} />
      )}
    </div>
  </>
);

export default LedgerTab;
