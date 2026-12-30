import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageBreadcrumb, PaginationControls, Preloader } from "@/components";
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

const StockManagementApp = () => {
  const navigate = useNavigate();
  const {
    paginatedItems,
    items,
    itemsTotal,
    itemsTotalStockQty,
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
  >((location.state as any)?.tab || "items");
  const [itemsPage, setItemsPage] = useState(1);
  const [stockInPage, setStockInPage] = useState(1);
  const [stockOutPage, setStockOutPage] = useState(1);
  const [ledgerPage, setLedgerPage] = useState(1);
  const [fundsPage, setFundsPage] = useState(1);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [itemTypeFilter, setItemTypeFilter] = useState<"All" | "Consumable" | "Non-Consumable" | "Finance">("All");
  const [ledgerItemId, setLedgerItemId] = useState("All");
  const [ledgerTxnTypeFilter, setLedgerTxnTypeFilter] = useState<"All" | "IN" | "OUT">("All");

  // NGO Funds transaction state
  const [fundsSearch, setFundsSearch] = useState("");
  const [fundsFlowFilter, setFundsFlowFilter] = useState<"All" | "Income" | "Expense">("All");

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
    let txns = (ngoFunds?.transactions || [])
      .slice()
      // Exclude auto-generated stock/asset issue entries – they are not real fund transactions
      .filter((t: any) => {
        const desc = String(t.description || "").toLowerCase();
        return (
          !desc.includes("issued from stock management") &&
          !desc.includes("issued from asset management")
        );
      });

    // Normalize and sort transactions newest-first by date then created_at
    txns.sort(
      (a: any, b: any) =>
        new Date(b.txn_date).getTime() - new Date(a.txn_date).getTime() ||
        new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime() ||
        Number(b.id || 0) - Number(a.id || 0),
    );

    if (fundsFlowFilter === "Income") {
      txns = txns.filter((t: any) =>
        ["Grant", "Donation", "Income", "IN"].includes(t.txn_type),
      );
    } else if (fundsFlowFilter === "Expense") {
      txns = txns.filter((t: any) => ["Expense", "OUT"].includes(t.txn_type));
    }

    if (fundsSearch.trim()) {
      const q = fundsSearch.trim().toLowerCase();
      txns = txns.filter((t: any) => {
        const desc = String(t.description || "").toLowerCase();
        const src = String(t.fund_source || "").toLowerCase();
        const type = String(t.txn_type || "").toLowerCase();
        const ref = String(t.reference_no || "").toLowerCase();
        const amt = String(t.amount || "");
        const projName = String(t.project_name || "").toLowerCase();
        const projCode = String(t.project_code || "").toLowerCase();
        return (
          desc.includes(q) ||
          src.includes(q) ||
          type.includes(q) ||
          ref.includes(q) ||
          amt.includes(q) ||
          projName.includes(q) ||
          projCode.includes(q)
        );
      });
    }

    return txns;
  }, [ngoFunds?.transactions, fundsFlowFilter, fundsSearch]);

  // Each transaction preserves its authentic overall ledger running balance
  const filteredTxnsWithBalance = filteredTxns;

  const fundsSummary = useMemo(() => {
    let totalIn = 0;
    let totalOut = 0;
    filteredTxns.forEach((t: any) => {
      const isIncome = ["Grant", "Donation", "Income", "IN"].includes(t.txn_type);
      const amt = Math.abs(Number(t.amount || 0));
      if (isIncome) {
        totalIn += amt;
      } else {
        totalOut += amt;
      }
    });

    return {
      totalIn,
      totalOut,
      remainingBalance: Number(ngoFunds?.summary?.balance || 0),
      count: filteredTxns.length,
    };
  }, [filteredTxns, ngoFunds?.summary?.balance]);

  useEffect(() => {
    const timer = setTimeout(() => {
      getItemsPaginated(itemsPage, ITEMS_PER_PAGE, search, categoryFilter, itemTypeFilter);
    }, 300);
    return () => clearTimeout(timer);
  }, [itemsPage, search, categoryFilter, itemTypeFilter]);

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

  const isNonConsumable = (item: any) => {
    if (item.item_type === "Non-Consumable") return true;
    if (item.asset_item_id) return true;
    if (String(item.consumable_type) === "2") return true;
    return false;
  };
  const isFinance = (item: any) => {
    if (item.item_type === "Finance") return true;
    if (String(item.consumable_type) === "3") return true;
    const cat = (item.category || "").toLowerCase();
    if (cat.includes("monetory") || cat.includes("finance") || cat.includes("financial")) return true;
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

  const displayStockQty = useMemo(() => {
    if (typeof itemsTotalStockQty === "number" && itemsTotalStockQty > 0) {
      return itemsTotalStockQty;
    }
    const pageSum = (paginatedItems || []).reduce(
      (sum: number, it: any) => sum + Number(it.current_stock || 0),
      0,
    );
    if (pageSum > 0) return pageSum;
    return itemsTotalStockQty || 0;
  }, [itemsTotalStockQty, paginatedItems]);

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

  // 4. Ledger Filtering & Sorting
  const filteredLedger = useMemo(() => {
    let list = ledger;
    if (ledgerTxnTypeFilter !== "All") {
      list = list.filter(
        (r: any) => String(r.txn_type || "").toUpperCase() === ledgerTxnTypeFilter,
      );
    }
    return list;
  }, [ledger, ledgerTxnTypeFilter]);

  const ledgerQuantitySummary = useMemo(() => {
    let totalIn = 0;
    let totalOut = 0;
    filteredLedger.forEach((r: any) => {
      const q = parseFloat(r.qty || 0);
      if (String(r.txn_type || "").toUpperCase() === "IN") {
        totalIn += q;
      } else if (String(r.txn_type || "").toUpperCase() === "OUT") {
        totalOut += q;
      }
    });
    return {
      totalIn,
      totalOut,
      totalFilteredQty: ledgerTxnTypeFilter === "IN" ? totalIn : ledgerTxnTypeFilter === "OUT" ? totalOut : (totalIn + totalOut),
      netQty: totalIn - totalOut,
      count: filteredLedger.length,
    };
  }, [filteredLedger, ledgerTxnTypeFilter]);

  const sortedLedger = useMemo(() => {
    if (!sortConfig || sortConfig.table !== "ledger") return filteredLedger;
    const { key: indexStr, direction } = sortConfig;
    const index = Number(indexStr);
    return [...filteredLedger].sort((a: any, b: any) => {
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
  }, [filteredLedger, sortConfig]);

  // 5. Funds Sorting
  const sortedFunds = useMemo(() => {
    if (!sortConfig || sortConfig.table !== "funds")
      return filteredTxnsWithBalance;
    const { key, direction } = sortConfig;
    return [...filteredTxnsWithBalance].sort((a: any, b: any) => {
      let valA: any = a[key as keyof typeof a];
      let valB: any = b[key as keyof typeof b];

      if (key === "amount_in") {
        valA = ["Grant", "Donation", "Income", "IN"].includes(a.txn_type) ? Number(a.amount || 0) : 0;
        valB = ["Grant", "Donation", "Income", "IN"].includes(b.txn_type) ? Number(b.amount || 0) : 0;
      } else if (key === "amount_out") {
        valA = ["Expense", "OUT"].includes(a.txn_type) ? Number(a.amount || 0) : 0;
        valB = ["Expense", "OUT"].includes(b.txn_type) ? Number(b.amount || 0) : 0;
      } else if (key === "amount" || key === "running_balance") {
        valA = Number(valA || 0);
        valB = Number(valB || 0);
      } else if (key === "txn_date") {
        valA = new Date(valA || 0).getTime();
        valB = new Date(valB || 0).getTime();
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
    <span
      key={`type-${row.id || Math.random()}`}
      className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold ${
        row.txn_type === "IN"
          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300"
          : "bg-rose-100 text-rose-800 dark:bg-rose-900/30 dark:text-rose-300"
      }`}
    >
      {row.txn_type}
    </span>,
    `${fmtNumber(row.qty)} ${resolveUnitForRow(row)}`.trim(),
    fmtNumber(row.balance_after),
    row.remarks || "-",
  ]);

  const ledgerPagination = paginateRows(ledgerRows, ledgerPage);
  const fundsPagination = paginateRows(sortedFunds, fundsPage, 10);

  useEffect(() => {
    setLedgerPage(1);
  }, [filteredLedger.length, ledgerTxnTypeFilter]);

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
            <div className="card p-4 mb-4">
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[200px]">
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
                <div className="w-full sm:w-56">
                  <select
                    value={categoryFilter}
                    onChange={(e) => {
                      setCategoryFilter(e.target.value);
                      setItemsPage(1);
                    }}
                    className="form-select text-sm w-full"
                  >
                    <option value="All">All Categories</option>
                    {benefitCategories.map((c: any) => (
                      <option key={c.id} value={c.id}>
                        {c.type_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="w-full sm:w-44">
                  <select
                    value={itemTypeFilter}
                    onChange={(e) => {
                      setItemTypeFilter(e.target.value as "All" | "Consumable" | "Non-Consumable" | "Finance");
                      setItemsPage(1);
                    }}
                    className="form-select text-sm w-full"
                  >
                    <option value="All">All Types</option>
                    <option value="Consumable">Consumable</option>
                    <option value="Non-Consumable">Non-Consumable</option>
                    <option value="Finance">Finance</option>
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setCategoryFilter("All");
                    setItemTypeFilter("All");
                    setItemsPage(1);
                  }}
                  className="btn bg-dark/20 text-sm font-medium text-slate-800 dark:text-slate-200 hover:text-white hover:bg-dark whitespace-nowrap"
                >
                  Reset
                </button>
              </div>

              {/* Total Stock Quantity & Filtered Summary Strip */}
              <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex flex-wrap items-center gap-4">
                  <span className="text-slate-500 dark:text-slate-400">
                    Total Current Stock Quantity: <strong className="text-emerald-600 dark:text-emerald-400 text-sm font-bold">{fmtNumber(displayStockQty)}</strong> units
                  </span>
                  {categoryFilter !== "All" && (
                    <>
                      <span className="text-slate-300 dark:text-slate-700">|</span>
                      <span className="text-slate-500 dark:text-slate-400">
                        Category: <span className="font-semibold text-primary">{benefitCategoryMap[categoryFilter] || categoryFilter}</span>
                      </span>
                    </>
                  )}
                  {itemTypeFilter !== "All" && (
                    <>
                      <span className="text-slate-300 dark:text-slate-700">|</span>
                      <span className="text-slate-500 dark:text-slate-400">
                        Type: <span className="font-semibold text-primary">{itemTypeFilter}</span>
                      </span>
                    </>
                  )}
                </div>
                <div className="text-slate-500 dark:text-slate-400">
                  Total Matching Items: <span className="font-semibold text-slate-700 dark:text-slate-300">{itemsTotal}</span>
                </div>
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
                              {item.item_type || (isNonConsumable(item) ? "Non-Consumable" : isFinance(item) ? "Finance" : "Consumable")}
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
                              {isFinance(item)
                                ? `Rs. ${fmtNumber(item.current_stock)}`
                                : `${fmtNumber(item.current_stock)} ${item.unit || ""}`.trim()}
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
            <div className="card p-4 mb-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
                  <div className="w-full sm:w-72">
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
                  <div className="w-full sm:w-48">
                    <select
                      value={ledgerTxnTypeFilter}
                      onChange={(e) => {
                        setLedgerTxnTypeFilter(e.target.value as "All" | "IN" | "OUT");
                        setLedgerPage(1);
                      }}
                      className="form-select w-full text-sm font-medium"
                    >
                      <option value="All">All Movements (IN &amp; OUT)</option>
                      <option value="IN">IN (Stock In)</option>
                      <option value="OUT">OUT (Stock Out)</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
                  {(["All", "IN", "OUT"] as const).map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => {
                        setLedgerTxnTypeFilter(type);
                        setLedgerPage(1);
                      }}
                      className={`px-3 py-1 text-xs font-semibold rounded-md transition-all ${
                        ledgerTxnTypeFilter === type
                          ? type === "IN"
                            ? "bg-emerald-600 text-white shadow-sm"
                            : type === "OUT"
                              ? "bg-rose-600 text-white shadow-sm"
                              : "bg-primary text-white shadow-sm"
                          : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                      }`}
                    >
                      {type === "All" ? "All" : type === "IN" ? "IN" : "OUT"}
                    </button>
                  ))}
                </div>
              </div>

              {/* Total Quantity & Metrics Summary Strip */}
              <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex flex-wrap items-center gap-4">
                  {ledgerTxnTypeFilter === "All" ? (
                    <>
                      <span className="text-slate-500 dark:text-slate-400">
                        Total In: <strong className="text-emerald-600 dark:text-emerald-400 font-bold">{fmtNumber(ledgerQuantitySummary.totalIn)}</strong>
                      </span>
                      <span className="text-slate-300 dark:text-slate-700">|</span>
                      <span className="text-slate-500 dark:text-slate-400">
                        Total Out: <strong className="text-rose-600 dark:text-rose-400 font-bold">{fmtNumber(ledgerQuantitySummary.totalOut)}</strong>
                      </span>
                      <span className="text-slate-300 dark:text-slate-700">|</span>
                      <span className="text-slate-500 dark:text-slate-400">
                        Total Movement Quantity: <strong className="text-slate-800 dark:text-slate-200 font-bold">{fmtNumber(ledgerQuantitySummary.totalFilteredQty)}</strong>
                      </span>
                    </>
                  ) : ledgerTxnTypeFilter === "IN" ? (
                    <span className="text-slate-500 dark:text-slate-400">
                      Total In Quantity: <strong className="text-emerald-600 dark:text-emerald-400 text-sm font-bold">{fmtNumber(ledgerQuantitySummary.totalIn)}</strong>
                    </span>
                  ) : (
                    <span className="text-slate-500 dark:text-slate-400">
                      Total Out Quantity: <strong className="text-rose-600 dark:text-rose-400 text-sm font-bold">{fmtNumber(ledgerQuantitySummary.totalOut)}</strong>
                    </span>
                  )}
                </div>
                <div className="text-slate-500 dark:text-slate-400">
                  Total Filtered Records: <span className="font-semibold text-slate-700 dark:text-slate-300">{ledgerQuantitySummary.count}</span>
                </div>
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

            {/* 2. Filter Toolbar */}
            <div className="card p-4 mb-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[280px]">
                  {/* Search input */}
                  <div className="relative flex-1 min-w-[200px] max-w-md">
                    <input
                      type="text"
                      value={fundsSearch}
                      onChange={(e) => {
                        setFundsSearch(e.target.value);
                        setFundsPage(1);
                      }}
                      className="form-input w-full pe-10 text-sm"
                      placeholder="Search by description, source, reference, amount..."
                    />
                    <span className="absolute inset-y-0 end-3 flex items-center text-slate-400">
                      <i className="mgc_search_line text-lg" />
                    </span>
                  </div>

                  {/* Flow Filter Buttons */}
                  <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded">
                    {(["All", "Income", "Expense"] as const).map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => {
                          setFundsFlowFilter(type);
                          setFundsPage(1);
                        }}
                        className={`px-3 py-1 text-xs font-semibold rounded transition-colors ${
                          fundsFlowFilter === type
                            ? type === "Income"
                              ? "bg-emerald-600 text-white shadow-sm"
                              : type === "Expense"
                              ? "bg-rose-600 text-white shadow-sm"
                              : "bg-primary text-white shadow-sm"
                            : "text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                        }`}
                      >
                        {type === "All"
                          ? "All Funds"
                          : type === "Income"
                          ? "Funds In (Income)"
                          : "Funds Out (Expenses)"}
                      </button>
                    ))}
                  </div>

                  {/* Reset Button */}
                  <button
                    type="button"
                    onClick={() => {
                      setFundsSearch("");
                      setFundsFlowFilter("All");
                      setFundsPage(1);
                    }}
                    className="btn bg-dark/20 text-sm font-medium text-slate-800 dark:text-slate-200 hover:text-white hover:bg-dark whitespace-nowrap"
                  >
                    Reset
                  </button>
                </div>
              </div>

              {/* Dynamic Summary Strip */}
              <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex flex-wrap items-center gap-4">
                  <span className="text-slate-500 dark:text-slate-400">
                    Total Funds In: <strong className="text-emerald-600 dark:text-emerald-400 text-sm font-bold">+{fmtNumber(fundsSummary.totalIn)}</strong>
                  </span>
                  <span className="text-slate-300 dark:text-slate-700">|</span>
                  <span className="text-slate-500 dark:text-slate-400">
                    Total Spent (Out): <strong className="text-rose-600 dark:text-rose-400 text-sm font-bold">-{fmtNumber(fundsSummary.totalOut)}</strong>
                  </span>
                  <span className="text-slate-300 dark:text-slate-700">|</span>
                  <span className="text-slate-500 dark:text-slate-400">
                    Current Balance: <strong className="text-primary text-sm font-bold">₹{fmtNumber(fundsSummary.remainingBalance)}</strong>
                  </span>
                  {fundsFlowFilter !== "All" && (
                    <>
                      <span className="text-slate-300 dark:text-slate-700">|</span>
                      <span className="text-slate-500 dark:text-slate-400">
                        Flow: <span className="font-semibold text-primary">{fundsFlowFilter === "Income" ? "Funds In" : "Funds Out"}</span>
                      </span>
                    </>
                  )}
                </div>

                <div className="text-slate-500 dark:text-slate-400">
                  Matching Records:{" "}
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    {fundsSummary.count}
                  </span>
                </div>
              </div>
            </div>

            {/* 3. Transactions Table */}
            <div className="card">
              <div className="overflow-x-auto">
                <table className="w-full divide-y divide-slate-200 dark:divide-slate-700">
                  <thead className="bg-slate-50 dark:bg-slate-900">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 w-16">
                        SL NO
                      </th>
                      <th
                        onClick={() => handleSort("funds", "txn_date")}
                        className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer hover:text-primary"
                      >
                        <div className="flex items-center gap-1">
                          Date
                          {renderSortIcon("funds", "txn_date")}
                        </div>
                      </th>
                      <th
                        onClick={() => handleSort("funds", "description")}
                        className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer hover:text-primary"
                      >
                        <div className="flex items-center gap-1">
                          Description
                          {renderSortIcon("funds", "description")}
                        </div>
                      </th>
                      <th
                        onClick={() => handleSort("funds", "fund_source")}
                        className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer hover:text-primary"
                      >
                        <div className="flex items-center gap-1">
                          Source / Head
                          {renderSortIcon("funds", "fund_source")}
                        </div>
                      </th>
                      <th
                        onClick={() => handleSort("funds", "txn_type")}
                        className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer hover:text-primary"
                      >
                        <div className="flex items-center gap-1">
                          Flow
                          {renderSortIcon("funds", "txn_type")}
                        </div>
                      </th>
                      <th
                        onClick={() => handleSort("funds", "amount_in")}
                        className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer hover:text-primary"
                      >
                        <div className="flex items-center justify-end gap-1">
                          Funds In (+)
                          {renderSortIcon("funds", "amount_in")}
                        </div>
                      </th>
                      <th
                        onClick={() => handleSort("funds", "amount_out")}
                        className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer hover:text-primary"
                      >
                        <div className="flex items-center justify-end gap-1">
                          Funds Out (-)
                          {renderSortIcon("funds", "amount_out")}
                        </div>
                      </th>
                      <th
                        onClick={() => handleSort("funds", "running_balance")}
                        className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer hover:text-primary"
                      >
                        <div className="flex items-center justify-end gap-1">
                          Balance
                          {renderSortIcon("funds", "running_balance")}
                        </div>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                    {fundsPageRows.length ? (
                      fundsPageRows.map((row: any, idx: number) => {
                        const isExp = ["Expense", "OUT"].includes(row.txn_type);
                        const isIn = !isExp;
                        const inAmt = isIn ? Number(row.amount || 0) : 0;
                        const outAmt = isExp ? Number(row.amount || 0) : 0;

                        return (
                          <tr
                            key={row.id || idx}
                            className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40"
                          >
                            <td className="px-4 py-3.5 text-xs text-slate-500 font-medium">
                              {idx + 1 + fundsStartIndex}
                            </td>
                            <td className="px-4 py-3.5 text-sm text-slate-600 dark:text-slate-300 whitespace-nowrap">
                              {fmtDate(row.txn_date)}
                            </td>
                            <td className="px-4 py-3.5 text-sm">
                              <span className="font-semibold text-slate-800 dark:text-slate-200 block">
                                {row.description}
                              </span>
                              {row.reference_no && (
                                <span className="text-xs text-slate-500 block truncate max-w-xs mt-0.5">
                                  Ref: {row.reference_no}
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3.5 text-sm">
                              {row.project_name ? (
                                <div className="space-y-1">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                                      <i className="mgc_folder_line text-xs" /> Project: {row.project_name}
                                    </span>
                                    {row.fund_source && (
                                      <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                                        {row.fund_source}
                                      </span>
                                    )}
                                  </div>
                                  {row.project_code && (
                                    <span className="text-[11px] text-slate-400 block font-normal">
                                      {row.project_code}
                                    </span>
                                  )}
                                </div>
                              ) : String(row.fund_source || "").toLowerCase().includes("beneficiary") ||
                                String(row.description || "").toLowerCase().includes("beneficiary") ? (
                                <div className="space-y-0.5">
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                                    <i className="mgc_user_heart_line text-xs" /> Beneficiary
                                  </span>
                                  {row.fund_source && row.fund_source !== "Beneficiary" && (
                                    <span className="text-[11px] text-slate-500 block">
                                      {row.fund_source}
                                    </span>
                                  )}
                                </div>
                              ) : String(row.fund_source || "").toLowerCase().includes("asset") ||
                                String(row.description || "").toLowerCase().includes("asset") ? (
                                <div>
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                                    <i className="mgc_computer_line text-xs" /> Asset Management
                                  </span>
                                </div>
                              ) : row.txn_type === "Donation" ? (
                                <div className="space-y-0.5">
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                                    <i className="mgc_user_smile_line text-xs" /> Donor: {row.fund_source || "Anonymous"}
                                  </span>
                                </div>
                              ) : (
                                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                                  {row.fund_source || "-"}
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3.5 text-sm whitespace-nowrap">
                              {isExp ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-800 dark:bg-rose-900/30 dark:text-rose-400">
                                  <i className="mgc_arrow_up_line text-xs" /> Funds Out
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400">
                                  <i className="mgc_arrow_down_line text-xs" /> Funds In ({row.txn_type})
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3.5 text-sm text-right whitespace-nowrap">
                              {inAmt > 0 ? (
                                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                                  +₹{fmtNumber(inAmt)}
                                </span>
                              ) : (
                                <span className="text-slate-400">-</span>
                              )}
                            </td>
                            <td className="px-4 py-3.5 text-sm text-right whitespace-nowrap">
                              {outAmt > 0 ? (
                                <span className="font-bold text-rose-600 dark:text-rose-400">
                                  -₹{fmtNumber(outAmt)}
                                </span>
                              ) : (
                                <span className="text-slate-400">-</span>
                              )}
                            </td>
                            <td className="px-4 py-3.5 text-sm font-bold text-slate-900 dark:text-white text-right whitespace-nowrap">
                              ₹{fmtNumber(row.running_balance)}
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td
                          colSpan={8}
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
