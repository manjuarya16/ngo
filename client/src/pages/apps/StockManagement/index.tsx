import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageBreadcrumb, Preloader } from "../../../components";
import { useStockStore } from "@/store/stockStore";
import { useStockMasterStore } from "@/store/stockMasterStore";
import { handleSuccessResponse, showConfirmDialog } from "@/utils/swalAlert";
import { useLocation } from "react-router-dom";
import {
  fmtNumber,
  fmtDate,
  StatCard,
  MovementTable,
} from "./components";
import useModuleAccess from "@/hooks/useModuleAccess";
import { detectUnit } from "@/helpers";

const ITEMS_PER_PAGE = 10;
function paginateRows<T>(
  rows: T[],
  page: number,
  pageSize: number = ITEMS_PER_PAGE,
) {
  const totalPages = Math.ceil(rows.length / pageSize);
  const startIndex = (page - 1) * pageSize;
  return {
    totalPages,
    startIndex,
    rows: rows.slice(startIndex, startIndex + pageSize),
  };
}

const PaginationControls = ({
  currentPage,
  totalPages,
  startIndex,
  totalItems,
  itemsPerPage = ITEMS_PER_PAGE,
  onPageChange,
}: {
  currentPage: number;
  totalPages: number;
  startIndex: number;
  totalItems: number;
  itemsPerPage?: number;
  onPageChange: (page: number) => void;
}) => {
  if (totalPages <= 1) return null;

  const getPageNumbers = (current: number, total: number) => {
    const delta = 1;
    const range: number[] = [];
    const result: (number | string)[] = [];
    let l: number | undefined;
    for (let i = 1; i <= total; i++) {
      if (
        i === 1 ||
        i === total ||
        (i >= current - delta && i <= current + delta)
      )
        range.push(i);
    }
    for (const i of range) {
      if (l) {
        if (i - l === 2) result.push(l + 1);
        else if (i - l > 2) result.push("...");
      }
      result.push(i);
      l = i;
    }
    return result;
  };

  return (
    <div className="flex justify-between items-center p-4">
      <div className="text-sm text-gray-600 dark:text-gray-400">
        Showing {startIndex + 1} to{" "}
        {Math.min(startIndex + itemsPerPage, totalItems)} of {totalItems}{" "}
        entries
      </div>
      <div className="flex gap-2">
        <button
          onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          disabled={currentPage === 1}
          className="btn btn-sm"
        >
          Previous
        </button>
        {getPageNumbers(currentPage, totalPages).map((page, index) => {
          if (page === "...") {
            return (
              <span
                key={`dots-${index}`}
                className="px-2 py-1 text-gray-500 self-center"
              >
                ...
              </span>
            );
          }
          return (
            <button
              key={page}
              onClick={() => onPageChange(page as number)}
              className={`btn btn-sm ${currentPage === page ? "bg-blue-600 text-white" : "bg-gray-200 dark:bg-gray-700"}`}
            >
              {page}
            </button>
          );
        })}
        <button
          onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
          disabled={currentPage === totalPages}
          className="btn btn-sm"
        >
          Next
        </button>
      </div>
    </div>
  );
};

const StockManagementApp = () => {
  const navigate = useNavigate();
  const {
    paginatedItems,
    items,
    itemsTotal,
    stockIn,
    stockInTotal,
    stockOut,
    stockOutTotal,
    ledger,
    summary,
    loading,
    getItemsPaginated,
    getItems,
    deleteItem,
    getStockInPaginated,
    getStockOutPaginated,
    getLedger,
    getSummary,
    benefitCategories,
    fetchBenefitCategories,
    ngoFunds,
    fetchNgoFunds,
    addNgoFundTransaction,
  } = useStockStore();
  const { masters, getAllMasters } = useStockMasterStore();
  const location = useLocation();
  const basePath = "/apps/stock-management";
  const isBasePath =
    location.pathname === basePath || location.pathname === `${basePath}/`;

  const [activeTab, setActiveTab] = useState<
    "items" | "in" | "out" | "ledger" | "funds"
  >("items");
  const [itemsPage, setItemsPage] = useState(1);
  const [stockInPage, setStockInPage] = useState(1);
  const [stockOutPage, setStockOutPage] = useState(1);
  const [ledgerPage, setLedgerPage] = useState(1);
  const [fundsPage, setFundsPage] = useState(1);
  const [search, setSearch] = useState("");
  const [itemTypeFilter, setItemTypeFilter] = useState<"All" | "Consumable" | "Non-Consumable" | "Finance">("All");
  const [ledgerItemId, setLedgerItemId] = useState("All");

  // NGO Funds transaction state
  const [txnFilter, setTxnFilter] = useState<"All" | "Income" | "Expense">(
    "All",
  );

  const { can_add, can_update, can_delete } = useModuleAccess("stock-items");

  // Sorting state
  const [sortConfig, setSortConfig] = useState<{
    table: string;
    key: string;
    direction: "asc" | "desc";
  } | null>(null);

  const handleSort = (table: string, key: string) => {
    setSortConfig((prev) => {
      if (prev && prev.table === table && prev.key === key) {
        return {
          table,
          key,
          direction: prev.direction === "asc" ? "desc" : "asc",
        };
      }
      return { table, key, direction: "asc" };
    });
    if (table === "items") setItemsPage(1);
    else if (table === "in") setStockInPage(1);
    else if (table === "out") setStockOutPage(1);
    else if (table === "ledger") setLedgerPage(1);
    else if (table === "funds") setFundsPage(1);
  };

  const renderSortIcon = (table: string, key: string) => {
    if (!sortConfig || sortConfig.table !== table || sortConfig.key !== key) {
      return (
        <i className="mgc_unfold_more_line text-xs text-slate-400 opacity-60" />
      );
    }
    return sortConfig.direction === "asc" ? (
      <i className="mgc_arrow_up_line text-xs text-primary" />
    ) : (
      <i className="mgc_arrow_down_line text-xs text-primary" />
    );
  };

  const filteredTxns = useMemo(() => {
    const txns = (ngoFunds?.transactions || [])
      .slice()
      // Exclude auto-generated stock/asset issue entries – they are not real fund transactions
      .filter((t: any) => {
        const desc = String(t.description || "").toLowerCase();
        return !desc.includes("issued from stock management") &&
          !desc.includes("issued from asset management");
      });
    // Normalize and sort transactions newest-first by date then created_at
    txns.sort(
      (a: any, b: any) =>
        new Date(b.txn_date).getTime() - new Date(a.txn_date).getTime() ||
        new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime() ||
        Number(b.id || 0) - Number(a.id || 0),
    );
    if (txnFilter === "All") return txns;
    if (txnFilter === "Income") {
      return txns.filter((t) =>
        ["Grant", "Donation", "Income"].includes(t.txn_type),
      );
    }
    return txns.filter((t) => t.txn_type === "Expense");
  }, [ngoFunds?.transactions, txnFilter]);

  // Recompute running balance for filtered views
  const filteredTxnsWithBalance = useMemo(() => {
    if (txnFilter === "All") return filteredTxns; // use DB running_balance as-is
    // For filtered views, recompute cumulative from the filtered rows (oldest first)
    const sorted = [...filteredTxns].sort(
      (a: any, b: any) =>
        new Date(a.txn_date).getTime() - new Date(b.txn_date).getTime() ||
        new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime() ||
        (a.id || 0) - (b.id || 0),
    );
    let running = 0;
    const withBalance = sorted.map((t: any) => {
      running += Math.abs(Number(t.amount || 0));
      return { ...t, running_balance: running };
    });
    // Return in original desc order
    return withBalance.reverse();
  }, [filteredTxns, txnFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      getItemsPaginated(itemsPage, ITEMS_PER_PAGE, search, undefined, itemTypeFilter);
    }, 300);
    return () => clearTimeout(timer);
  }, [itemsPage, search, itemTypeFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      getStockInPaginated(stockInPage, ITEMS_PER_PAGE, search);
    }, 300);
    return () => clearTimeout(timer);
  }, [stockInPage, search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      getStockOutPaginated(stockOutPage, ITEMS_PER_PAGE, search);
    }, 300);
    return () => clearTimeout(timer);
  }, [stockOutPage, search]);

  useEffect(() => {
    void (async () => {
      await getLedger();
      await getSummary();
      await fetchBenefitCategories();
      await fetchNgoFunds();
      await getItems();
      await getAllMasters();
    })();
  }, []);

  const benefitCategoryMap = useMemo(
    () =>
      Object.fromEntries(
        benefitCategories.map((c) => [String(c.id), c.type_name]),
      ),
    [benefitCategories],
  );

  const isNonConsumable = (item: any) => !!item.asset_item_id;
  const isFinance = (item: any) => {
    if (item.benefit_item_id && masters.length > 0) {
      const masterItem = masters.find((m) => String(m.id) === String(item.benefit_item_id));
      if (masterItem && String(masterItem.consumable_type) === "3") {
        return true;
      }
    }
    return false;
  };

  // Items Tab Handlers
  const filteredItems = paginatedItems;

  // 1. Items Sorting
  const sortedItems = useMemo(() => {
    if (!sortConfig || sortConfig.table !== "items") return filteredItems;
    const { key, direction } = sortConfig;
    return [...filteredItems].sort((a: any, b: any) => {
      let valA = a[key as keyof typeof a];
      let valB = b[key as keyof typeof b];

      if (key === "item_type") {
        valA = isNonConsumable(a) ? "Non-Consumable" : isFinance(a) ? "Finance" : "Consumable";
        valB = isNonConsumable(b) ? "Non-Consumable" : isFinance(b) ? "Finance" : "Consumable";
      }

      if (key === "benefit_category_id") {
        valA = a.benefit_category_id
          ? benefitCategoryMap[String(a.benefit_category_id)] || a.category || ""
          : a.category || "";
        valB = b.benefit_category_id
          ? benefitCategoryMap[String(b.benefit_category_id)] || b.category || ""
          : b.category || "";
      }

      if (key === "current_stock") {
        valA = Number(valA || 0);
        valB = Number(valB || 0);
      }

      if (valA === undefined || valA === null) valA = "";
      if (valB === undefined || valB === null) valB = "";

      if (typeof valA === "number" && typeof valB === "number") {
        return direction === "asc" ? valA - valB : valB - valA;
      }
      return direction === "asc"
        ? String(valA).localeCompare(String(valB))
        : String(valB).localeCompare(String(valA));
    });
  }, [filteredItems, sortConfig, benefitCategoryMap]);

  // 2. Stock In Sorting
  const sortedStockIn = useMemo(() => {
    if (!sortConfig || sortConfig.table !== "in") {
      return [...stockIn].sort((a: any, b: any) => {
        const dateA = new Date(a.received_date).getTime();
        const dateB = new Date(b.received_date).getTime();
        if (dateA !== dateB) return dateB - dateA;
        return Number(b.id || 0) - Number(a.id || 0);
      });
    }

    const { key: indexStr, direction } = sortConfig;
    const index = Number(indexStr);
    return [...stockIn].sort((a: any, b: any) => {
      let valA: any;
      let valB: any;

      switch (index) {
        case 0: // Date
          valA = a.received_date;
          valB = b.received_date;
          break;
        case 1: // Item
          valA = `${a.item_code || ""} ${a.item_name || ""}`.trim();
          valB = `${b.item_code || ""} ${b.item_name || ""}`.trim();
          break;
        case 2: // Qty
          valA = Number(a.qty || 0);
          valB = Number(b.qty || 0);
          break;
        case 3: // Source
          valA = a.source || "";
          valB = b.source || "";
          break;
        case 4: // Vendor/Donor
          valA = a.vendor_donor_name || "";
          valB = b.vendor_donor_name || "";
          break;
        case 5: // Invoice No
          valA = a.invoice_no || "";
          valB = b.invoice_no || "";
          break;
        case 6: // Unit Cost
          valA = Number(a.unit_cost || 0);
          valB = Number(b.unit_cost || 0);
          break;
        case 7: // Total Cost
          valA = Number(a.total_cost || 0);
          valB = Number(b.total_cost || 0);
          break;
        case 8: // Remarks
          valA = a.remarks || "";
          valB = b.remarks || "";
          break;
        case 9: // Fund Balance After
          valA = Number(a.balance_after || 0);
          valB = Number(b.balance_after || 0);
          break;
        default:
          return 0;
      }

      if (valA === undefined || valA === null) valA = "";
      if (valB === undefined || valB === null) valB = "";

      if (typeof valA === "number" && typeof valB === "number") {
        return direction === "asc" ? valA - valB : valB - valA;
      }
      return direction === "asc"
        ? String(valA).localeCompare(String(valB))
        : String(valB).localeCompare(String(valA));
    });
  }, [stockIn, sortConfig]);

  // 3. Stock Out Sorting
  const sortedStockOut = useMemo(() => {
    if (!sortConfig || sortConfig.table !== "out") return stockOut;
    const { key: indexStr, direction } = sortConfig;
    const index = Number(indexStr);
    return [...stockOut].sort((a: any, b: any) => {
      let valA: any;
      let valB: any;

      switch (index) {
        case 0: // Date
          valA = a.issue_date;
          valB = b.issue_date;
          break;
        case 1: // Item
          valA = `${a.item_code || ""} ${a.item_name || ""}`.trim();
          valB = `${b.item_code || ""} ${b.item_name || ""}`.trim();
          break;
        case 2: // Qty
          valA = Number(a.qty || 0);
          valB = Number(b.qty || 0);
          break;
        case 3: // Beneficiary
          valA = a.beneficiary_name || a.beneficiary_id || "";
          valB = b.beneficiary_name || b.beneficiary_id || "";
          break;
        case 4: // Purpose
          valA = a.purpose || "";
          valB = b.purpose || "";
          break;
        case 5: // Issued By
          valA = a.issued_by || "";
          valB = b.issued_by || "";
          break;
        case 6: // Remarks
          valA = a.remarks || "";
          valB = b.remarks || "";
          break;
        default:
          return 0;
      }

      if (valA === undefined || valA === null) valA = "";
      if (valB === undefined || valB === null) valB = "";

      if (typeof valA === "number" && typeof valB === "number") {
        return direction === "asc" ? valA - valB : valB - valA;
      }
      return direction === "asc"
        ? String(valA).localeCompare(String(valB))
        : String(valB).localeCompare(String(valA));
    });
  }, [stockOut, sortConfig]);

  // 4. Ledger Sorting
  const sortedLedger = useMemo(() => {
    if (!sortConfig || sortConfig.table !== "ledger") return ledger;
    const { key: indexStr, direction } = sortConfig;
    const index = Number(indexStr);
    return [...ledger].sort((a: any, b: any) => {
      let valA: any;
      let valB: any;

      switch (index) {
        case 0: // Date
          valA = a.txn_datetime;
          valB = b.txn_datetime;
          break;
        case 1: // Item
          valA = `${a.item_code || ""} ${a.item_name || ""}`.trim();
          valB = `${b.item_code || ""} ${b.item_name || ""}`.trim();
          break;
        case 2: // Type
          valA = a.txn_type || "";
          valB = b.txn_type || "";
          break;
        case 3: // Qty
          valA = Number(a.qty || 0);
          valB = Number(b.qty || 0);
          break;
        case 4: // Balance After
          valA = Number(a.balance_after || 0);
          valB = Number(b.balance_after || 0);
          break;
        case 5: // Remarks
          valA = a.remarks || "";
          valB = b.remarks || "";
          break;
        default:
          return 0;
      }

      if (valA === undefined || valA === null) valA = "";
      if (valB === undefined || valB === null) valB = "";

      if (typeof valA === "number" && typeof valB === "number") {
        return direction === "asc" ? valA - valB : valB - valA;
      }
      return direction === "asc"
        ? String(valA).localeCompare(String(valB))
        : String(valB).localeCompare(String(valA));
    });
  }, [ledger, sortConfig]);

  // 5. Funds Sorting
  const sortedFunds = useMemo(() => {
    if (!sortConfig || sortConfig.table !== "funds")
      return filteredTxnsWithBalance;
    const { key, direction } = sortConfig;
    return [...filteredTxnsWithBalance].sort((a: any, b: any) => {
      let valA = a[key as keyof typeof a];
      let valB = b[key as keyof typeof b];

      if (valA === undefined || valA === null) valA = "";
      if (valB === undefined || valB === null) valB = "";

      if (key === "amount" || key === "running_balance") {
        valA = Number(valA || 0);
        valB = Number(valB || 0);
      }

      if (typeof valA === "number" && typeof valB === "number") {
        return direction === "asc" ? valA - valB : valB - valA;
      }
      return direction === "asc"
        ? String(valA).localeCompare(String(valB))
        : String(valB).localeCompare(String(valA));
    });
  }, [filteredTxnsWithBalance, sortConfig]);

  const itemRows = sortedItems;
  const resolveUnitForRow = (row: any) => {
    const isValid = (u?: string) => u && u !== "Piece" && u !== "Pcs";
    if (isValid(row.unit)) return row.unit;
    // Try matching against known items
    const matchedItem = items.find(
      (i: any) => String(i.id) === String(row.item_id) || i.code === row.item_code || i.name === row.item_name,
    );
    if (matchedItem && isValid(matchedItem.unit)) return matchedItem.unit;
    const categoryName = row.benefit_category_name || (matchedItem ? matchedItem.benefit_category_name : "") || "";
    const itemName = row.item_name || (matchedItem ? matchedItem.name : "") || "";
    return detectUnit(categoryName, itemName);
  };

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

  const stockInPageRows = sortedStockIn.map((row) => [
    fmtDate(row.received_date),
    `${row.item_code || ""} ${row.item_name || ""}`.trim(),
    `${fmtNumber(row.qty)} ${resolveUnitForRow(row)}`.trim(),
    row.source,
    row.payment_mode ? (
      <span className={`inline-flex items-center gap-1.5 py-1 px-2 rounded text-xs font-medium ${row.payment_mode === 'Cash' ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'}`}>
        {row.payment_mode}
      </span>
    ) : "-",
    row.vendor_donor_name || "-",
    row.invoice_file ? (
      <a
        href="#"
        onClick={(e) => handleViewInvoice(e, row.invoice_file!)}
        className="text-blue-500 hover:underline"
        title="View Invoice"
      >
        {row.invoice_no || "View Invoice"}
      </a>
    ) : (
      row.invoice_no || "-"
    ),
    `Rs. ${fmtNumber(row.unit_cost)}`,
    `Rs. ${fmtNumber(row.total_cost)}`,
    row.remarks || "-",
  ]);
  const stockOutPageRows = sortedStockOut.map((row) => [
    fmtDate(row.issue_date),
    `${row.item_code || ""} ${row.item_name || ""}`.trim(),
    `${fmtNumber(row.qty)} ${resolveUnitForRow(row)}`.trim(),
      row.project_id ? "Project" : ((row.purpose as string) === "Beneficiary Tracking" ? "Beneficiary" : "Issue Stock"),
    row.beneficiary_name || row.beneficiary_id || "-",
    (row.purpose as string) === "Beneficiary Tracking" ? "Other" : row.purpose,
    row.issued_by || "-",
    row.remarks || "-",
  ]);

  const ledgerRows = (sortConfig?.table === "ledger"
    ? [...sortedLedger]
    : [...sortedLedger].sort(
        (a: any, b: any) =>
          new Date(b.txn_datetime || 0).getTime() -
          new Date(a.txn_datetime || 0).getTime(),
      )
  ).map((row) => [
    fmtDate(row.txn_datetime),
    `${row.item_code || ""} ${row.item_name || ""}`.trim(),
    row.txn_type,
    `${fmtNumber(row.qty)} ${resolveUnitForRow(row)}`.trim(),
    fmtNumber(row.balance_after),
    row.remarks || "-",
  ]);

  const ledgerPagination = paginateRows(ledgerRows, ledgerPage);
  const fundsPagination = paginateRows(sortedFunds, fundsPage, 10);

  useEffect(() => {
    setLedgerPage(1);
  }, [ledger.length]);

  useEffect(() => {
    setFundsPage(1);
  }, [filteredTxnsWithBalance.length]);

  useEffect(() => {
    if (
      ledgerPage > ledgerPagination.totalPages &&
      ledgerPagination.totalPages > 0
    ) {
      setLedgerPage(ledgerPagination.totalPages);
    }
  }, [ledgerPage, ledgerPagination.totalPages]);

  useEffect(() => {
    if (
      fundsPage > fundsPagination.totalPages &&
      fundsPagination.totalPages > 0
    ) {
      setFundsPage(fundsPagination.totalPages);
    }
  }, [fundsPage, fundsPagination.totalPages]);

  const ledgerPageRows = ledgerPagination.rows;
  const fundsPageRows = fundsPagination.rows;

  const itemStartIndex = (itemsPage - 1) * ITEMS_PER_PAGE;
  const stockInStartIndex = (stockInPage - 1) * ITEMS_PER_PAGE;
  const stockOutStartIndex = (stockOutPage - 1) * ITEMS_PER_PAGE;
  const ledgerStartIndex = ledgerPagination.startIndex;
  const fundsStartIndex = fundsPagination.startIndex;

  const itemTotalPages = Math.ceil(itemsTotal / ITEMS_PER_PAGE);
  const stockInTotalPages = Math.ceil(stockInTotal / ITEMS_PER_PAGE);
  const stockOutTotalPages = Math.ceil(stockOutTotal / ITEMS_PER_PAGE);
  const ledgerTotalPages = ledgerPagination.totalPages;
  const fundsTotalPages = fundsPagination.totalPages;

  const itemTotal = itemsTotal;
  const localStockInTotal = stockInTotal;
  const localStockOutTotal = stockOutTotal;
  const ledgerTotal = ledgerRows.length;
  const fundsTotal = sortedFunds.length;

  const renderPagination = (
    page: number,
    totalPagesValue: number,
    startIndexValue: number,
    totalItemsValue: number,
    onPageChange: (page: number) => void,
  ) => (
    <PaginationControls
      currentPage={page}
      totalPages={totalPagesValue}
      startIndex={startIndexValue}
      totalItems={totalItemsValue}
      itemsPerPage={ITEMS_PER_PAGE}
      onPageChange={onPageChange}
    />
  );

  const handleDeleteItem = async (item: any) => {
    const result = await showConfirmDialog(
      "Are you sure?",
      `Delete ${item.name} permanently?`,
    );
    if (!result.isConfirmed || !item.id) return;
    await deleteItem(item.id);
    handleSuccessResponse("Stock Item", "deleted", null);
  };

  const changeLedgerFilter = async (value: string) => {
    setLedgerItemId(value);
    setLedgerPage(1);
    await getLedger(value === "All" ? undefined : value);
  };

  const setActiveTabAndClearSort = (
    tab: "items" | "in" | "out" | "ledger" | "funds",
  ) => {
    setActiveTab(tab);
    setSortConfig(null);
  };

  return (
    <div>
      <PageBreadcrumb
        title="Stock Management"
        name="Stock Management"
        breadCrumbItems={["Apps", "Stock Management"]}
      />

      <div className="mt-6">
        <div className="grid lg:grid-cols-4 md:grid-cols-2 grid-cols-1 gap-6 mb-6 items-stretch">
          <StatCard
            label="Total Items"
            value={summary?.total_items || paginatedItems.length || 0}
            icon="mgc_box_3_line"
            tone="bg-primary/20 text-primary"
          />
          <StatCard
            label="Stock Quantity"
            value={fmtNumber(summary?.total_stock || 0)}
            icon="mgc_inventory_line"
            tone="bg-success/20 text-success"
          />
        </div>

        <div className="card mb-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["items", "Items", "mgc_box_3_line"],
                  ["in", "Stock In", "mgc_arrow_down_circle_line"],
                  ["out", "Stock Out", "mgc_arrow_up_circle_line"],
                  ["ledger", "Ledger", "mgc_file_check_line"],
                  ["funds", "Funds", "mgc_safe_line"],
                ] as const
              ).map(([key, label, icon]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveTabAndClearSort(key)}
                  className={`btn text-sm font-medium flex items-center gap-2 whitespace-nowrap ${activeTab === key
                    ? "bg-primary text-white"
                    : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300"
                    }`}
                >
                  <i className={`${icon} text-base`} />
                  {label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => navigate("/apps/stock-management/stock-out")}
                className="btn bg-warning/20 text-sm font-medium text-warning hover:text-white hover:bg-warning flex items-center gap-2"
              >
                <i className="mgc_send_line text-base" />
                Issue Stock
              </button>
              {/* <button
                type="button"
                onClick={() => navigate("/apps/stock-management/donor-history")}
                className="btn bg-info/20 text-sm font-medium text-info hover:text-white hover:bg-info flex items-center gap-2"
              >
                <i className="mgc_history_line text-base" />
                Donor History
              </button> */}
              {can_add && (
                <button
                  type="button"
                  onClick={() => navigate("/apps/stock-management/stock-entry")}
                  className="btn bg-blue-600 text-white"
                >
                  <i className="mgc_add_circle_line me-2"></i>
                  Add Item
                </button>
              )}
            </div>
          </div>
        </div>

        {activeTab === "items" && (
          <>
            <div className="card px-5 py-3 mb-4">
              <div className="flex items-center gap-3">
                <div className="relative flex-1">
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setItemsPage(1);
                    }}
                    className="form-input w-full pe-10 text-sm"
                    placeholder="Search by code, item, location..."
                  />
                  <span className="absolute inset-y-0 end-3 flex items-center text-slate-400">
                    <i className="mgc_search_line text-lg" />
                  </span>
                </div>
                <select
                  value={itemTypeFilter}
                  onChange={(e) => {
                    setItemTypeFilter(e.target.value as "All" | "Consumable" | "Non-Consumable" | "Finance");
                    setItemsPage(1);
                  }}
                  className="form-select text-sm flex-1"
                >
                  <option value="All">All Types</option>
                  <option value="Consumable">Consumable</option>
                  <option value="Non-Consumable">Non-Consumable</option>
                  <option value="Finance">Finance</option>
                </select>
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setItemTypeFilter("All");
                    setItemsPage(1);
                  }}
                  className="btn bg-dark/20 text-sm font-medium text-slate-800 dark:text-slate-200 hover:text-white hover:bg-dark flex-1"
                >
                  Reset
                </button>
              </div>
            </div>

            <div className="card">
              {loading ? (
                <div className="flex justify-center items-center h-64">
                  <Preloader />
                </div>
              ) : (
                <div className="overflow-x-hidden">
                  <table className="table-fixed w-full divide-y divide-slate-200 dark:divide-slate-700">
                    <thead className="bg-slate-50 dark:bg-slate-900">
                      <tr>
                        {[
                          ["Sl No", "sl_no", "w-16"],
                          ["Code", "code", "w-28"],
                          ["Name", "name", "w-auto min-w-[200px]"],
                          ["Item Type", "item_type", "w-32"],
                          ["Category", "benefit_category_id", "w-32"],
                          ["Serial No", "serial_no", "w-32"],
                          ["Unit", "unit", "w-20"],
                          ["Current Stock", "current_stock", "w-36"],
                          // ["Location", "location", "w-32"],
                        ].map(([label, key, widthClass]) => (
                          <th
                            key={key}
                            onClick={() => handleSort("items", key)}
                            className={`px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400 cursor-pointer select-none whitespace-nowrap ${widthClass || ""}`}
                          >
                            <div className="flex items-center gap-1">
                              {label}
                              {renderSortIcon("items", key)}
                            </div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                      {itemRows.length ? (
                        itemRows.map((item: any, idx: number) => (
                          <tr
                            key={item.id}
                            className="hover:bg-slate-50 dark:hover:bg-slate-900"
                          >
                            <td className="px-4 py-4 text-sm text-slate-600 dark:text-slate-400 whitespace-nowrap">
                              {itemStartIndex + idx + 1}
                            </td>
                            <td className="px-4 py-4 text-sm font-medium whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() =>
                                  navigate(
                                    `/apps/stock-management/detail/${item.id}`,
                                  )
                                }
                                className="text-primary hover:underline font-mono font-semibold"
                                title="View Detail"
                              >
                                {item.code}
                              </button>
                            </td>
                            <td className="px-4 py-4 text-sm text-slate-900 dark:text-slate-100 truncate max-w-[320px]">
                              {item.name}
                            </td>
                            <td className="px-4 py-4 text-sm text-slate-600 dark:text-slate-300">
                              {isNonConsumable(item) ? "Non-Consumable" : isFinance(item) ? "Finance" : "Consumable"}
                            </td>
                            <td className="px-4 py-4 text-sm text-slate-600 dark:text-slate-300 whitespace-nowrap">
                              {item.benefit_category_id
                                ? benefitCategoryMap[String(item.benefit_category_id)] || item.category || "-"
                                : item.category || "-"}
                            </td>
                            <td className="px-4 py-4 text-sm text-slate-600 dark:text-slate-300">
                              {item.serial_no || "-"}
                            </td>
                            <td className="px-4 py-4 text-sm text-slate-600 dark:text-slate-300">
                              {item.unit}
                            </td>
                            <td className="px-4 py-4 text-sm font-semibold text-slate-900 dark:text-white">
                              {fmtNumber(item.current_stock)} {item.unit}
                            </td>
                            {/* <td className="px-4 py-4 text-sm text-slate-600 dark:text-slate-300 truncate max-w-[160px]">
                              {item.location || "-"}
                            </td> */}

                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td
                            colSpan={8}
                            className="py-12 text-center text-slate-400"
                          >
                            <i className="mgc_inbox_line text-4xl block mb-2 opacity-50" />
                            No stock items found
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
              {!loading &&
                renderPagination(
                  itemsPage,
                  itemTotalPages,
                  itemStartIndex,
                  itemTotal,
                  setItemsPage,
                )}
            </div>
          </>
        )}

        {activeTab === "in" && (
          <div className="card">
            <MovementTable
              headings={[
                "Date",
                "Item",
                "Qty",
                "Source",
                "Payment Mode",
                "Vendor/Donor",
                "Invoice No",
                "Unit Cost",
                "Total Cost",
                "Remarks",
              ]}
              rows={stockInPageRows}
              columnClassNames={[
                "w-28",
                "min-w-[160px]",
                "w-32",
                "w-28",
                "w-28",
                "min-w-[160px]",
                "w-28",
                "w-28",
                "w-28",
                "min-w-[200px]",
              ]}
              onHeaderClick={(index) => handleSort("in", String(index))}
              sortIndex={
                sortConfig?.table === "in" ? Number(sortConfig.key) : null
              }
              sortDirection={
                sortConfig?.table === "in" ? sortConfig.direction : null
              }
            />
            {renderPagination(
              stockInPage,
              stockInTotalPages,
              stockInStartIndex,
              localStockInTotal,
              setStockInPage,
            )}
          </div>
        )}

        {activeTab === "out" && (
          <div className="card">
            <MovementTable
              headings={[
                "Date",
                "Item",
                "Qty",
                "Source",
                "Beneficiary",
                "Purpose",
                "Issued By",
                "Remarks",
              ]}
              rows={stockOutPageRows}
              columnClassNames={[
                "w-28",
                "min-w-[160px]",
                "w-32",
                "w-28",
                "min-w-[160px]",
                "w-28",
                "w-28",
                "min-w-[200px]",
              ]}
              onHeaderClick={(index) => handleSort("out", String(index))}
              sortIndex={
                sortConfig?.table === "out" ? Number(sortConfig.key) : null
              }
              sortDirection={
                sortConfig?.table === "out" ? sortConfig.direction : null
              }
            />
            {renderPagination(
              stockOutPage,
              stockOutTotalPages,
              stockOutStartIndex,
              localStockOutTotal,
              setStockOutPage,
            )}
          </div>
        )}

        {activeTab === "ledger" && (
          <>
            <div className="card p-5 mb-4">
              <div className="max-w-sm">
                <select
                  value={ledgerItemId}
                  onChange={(e) => changeLedgerFilter(e.target.value)}
                  className="form-select w-full text-sm"
                >
                  <option value="All">All Items</option>
                  {items.map((item: any) => (
                    <option key={item.id} value={item.id}>
                      {item.code} - {item.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="card">
              <MovementTable
                headings={[
                  "Date",
                  "Item",
                  "Type",
                  "Qty",
                  "Balance After",
                  "Remarks",
                ]}
                rows={ledgerPageRows}
                columnClassNames={[
                  "w-28",
                  "w-[160px]",
                  "w-24",
                  "w-32",
                  "w-28",
                  "w-[140px]",
                ]}
                onHeaderClick={(index) => handleSort("ledger", String(index))}
                sortIndex={
                  sortConfig?.table === "ledger" ? Number(sortConfig.key) : null
                }
                sortDirection={
                  sortConfig?.table === "ledger" ? sortConfig.direction : null
                }
              />
              {renderPagination(
                ledgerPage,
                ledgerTotalPages,
                ledgerStartIndex,
                ledgerTotal,
                setLedgerPage,
              )}
            </div>
          </>
        )}

        {activeTab === "funds" && (
          <>
            {/* 1. Summary Cards */}
            <div className="grid lg:grid-cols-4 md:grid-cols-2 grid-cols-1 gap-6 mb-6 items-stretch">
              <StatCard
                label="Total Funds Received (FY)"
                value={`₹${fmtNumber(ngoFunds?.summary?.totalReceived || 0)}`}
                icon="mgc_currency_rupee_line"
                tone="bg-primary/20 text-primary"
              />
              <StatCard
                label="Total Funds Received (All Time)"
                value={`₹${fmtNumber(ngoFunds?.summary?.totalReceivedAllTime || 0)}`}
                icon="mgc_currency_rupee_2_line"
                tone="bg-info/20 text-info"
              />
              <StatCard
                label="Total Funds Spent"
                value={`₹${fmtNumber(ngoFunds?.summary?.totalSpent || 0)}`}
                icon="mgc_shopping_cart_line"
                tone="bg-danger/20 text-danger"
              />
              <StatCard
                label="Balance"
                value={`₹${fmtNumber(ngoFunds?.summary?.balance || 0)}`}
                icon="mgc_bank_card_line"
                tone={
                  (ngoFunds?.summary?.balance || 0) < 0
                    ? "bg-danger/20 text-danger"
                    : "bg-success/20 text-success"
                }
              />
            </div>

            {/* 3. Dropdown Filter & Add Transaction Action */}
            <div className="card p-5 mb-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="max-w-xs w-full">
                  <select
                    value={txnFilter}
                    onChange={(e) => {
                      setTxnFilter(e.target.value as any);
                      setFundsPage(1);
                    }}
                    className="form-select w-full text-sm"
                  >
                    <option value="All">All Types (Income & Expense)</option>
                    <option value="Income">
                      Income (Grants / Donations / Income)
                    </option>
                    <option value="Expense">Expense (Direct Expenses)</option>
                  </select>
                </div>
                {can_add && (
                  <button
                    type="button"
                    onClick={() =>
                      navigate("/apps/stock-management/add-fund-transaction")
                    }
                    className="btn bg-primary text-sm font-medium text-white hover:bg-primary-600 flex items-center gap-2"
                  >
                    <i className="mgc_add_line text-base" />
                    Add Transaction
                  </button>
                )}
              </div>
            </div>

            {/* 4. Transactions Table */}
            <div className="card">
              <div className="overflow-x-hidden">
                <table className="table-fixed w-full divide-y divide-slate-200 dark:divide-slate-700">
                  <thead className="bg-slate-50 dark:bg-slate-900">
                    <tr>
                      {[
                        ["Date", "txn_date"],
                        ["Description", "description"],
                        ["Source / Head", "fund_source"],
                        ["Type", "txn_type"],
                        ["Amount", "amount"],
                        [
                          txnFilter === "All"
                            ? "Overall Running Balance"
                            : txnFilter === "Income"
                              ? "Cumulative Income"
                              : "Cumulative Expense",
                          "running_balance",
                        ],
                      ].map(([label, key]) => (
                        <th
                          key={key}
                          onClick={() => handleSort("funds", key)}
                          className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400 cursor-pointer select-none"
                        >
                          <div className="flex items-center gap-1">
                            {label}
                            {renderSortIcon("funds", key)}
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                    {fundsPageRows.length ? (
                      fundsPageRows.map((row: any) => {
                        const isExp = row.txn_type === "Expense";
                        const typeBadgeColor =
                          row.txn_type === "Grant"
                            ? "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400"
                            : row.txn_type === "Donation"
                              ? "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400"
                              : row.txn_type === "Income"
                                ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400"
                                : "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400"; // Expense

                        return (
                          <tr
                            key={row.id}
                            className="hover:bg-slate-50 dark:hover:bg-slate-900"
                          >
                            <td className="px-4 py-4 text-sm text-slate-600 dark:text-slate-300">
                              {fmtDate(row.txn_date)}
                            </td>
                            <td className="px-4 py-4 text-sm font-medium text-slate-950 dark:text-white truncate max-w-[320px]">
                              {row.description}
                              {row.reference_no && (
                                <span className="block text-xs text-slate-400 font-normal mt-0.5">
                                  Ref: {row.reference_no}
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-4 text-sm text-slate-700 dark:text-slate-300">
                              {row.fund_source}
                            </td>
                            <td className="px-4 py-4 text-sm">
                              <span
                                className={`inline-flex px-2.5 py-1 rounded text-xs font-semibold uppercase tracking-wider ${typeBadgeColor}`}
                              >
                                {row.txn_type}
                              </span>
                            </td>
                            <td
                              className={`px-4 py-4 text-sm font-semibold ${isExp ? "text-danger" : "text-success"}`}
                            >
                              {isExp ? "-" : "+"} ₹{fmtNumber(row.amount)}
                            </td>
                            <td className="px-4 py-4 text-sm font-bold text-slate-950 dark:text-white">
                              ₹{fmtNumber(row.running_balance)}
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td
                          colSpan={6}
                          className="py-12 text-center text-slate-400"
                        >
                          <i className="mgc_inbox_line text-4xl block mb-2 opacity-50" />
                          No transactions found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {renderPagination(
                fundsPage,
                fundsTotalPages,
                fundsStartIndex,
                fundsTotal,
                setFundsPage,
              )}
            </div>
          </>
        )}

      </div>
    </div>
  );
};

export default StockManagementApp;
