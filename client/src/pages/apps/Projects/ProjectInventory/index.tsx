import { useEffect, useMemo, useState } from "react";
import { PageBreadcrumb, PaginationControls, Preloader } from "@/components";
import { useProjectManagementStore } from "@/store/projectManagementStore";
import {
  formatCurrency,
  statusBadgeClass,
} from "../components/shared/ProjectFormComponents";

type ActiveTab = "items" | "stockIn" | "stockOut" | "ledger" | "funds";

const ITEMS_PER_PAGE = 10;

function paginateRows<T>(
  rows: T[],
  page: number,
  pageSize: number = ITEMS_PER_PAGE,
) {
  const totalPages = Math.ceil(rows.length / pageSize) || 1;
  const validPage = Math.min(Math.max(1, page), totalPages);
  const startIndex = (validPage - 1) * pageSize;
  return {
    totalPages,
    startIndex,
    rows: rows.slice(startIndex, startIndex + pageSize),
  };
}

const fmtNumber = (value: unknown) =>
  Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });

const fmtDate = (value?: string | null) =>
  value ? new Date(value).toLocaleDateString("en-IN") : "-";

const inventoryKey = (row: {
  donation_item_id?: number | string;
  item_name?: string;
  item_kind?: string;
  unit?: string;
}) =>
  row.donation_item_id
    ? `donation-${row.donation_item_id}`
    : `item-${String(row.item_name || "").toLowerCase()}-${String(
        row.item_kind || "",
      ).toLowerCase()}-${String(row.unit || "").toLowerCase()}`;

const ProjectInventoryPage = () => {
  const { projectInventory, loading, fetchProjectInventory } =
    useProjectManagementStore();
  const [activeTab, setActiveTab] = useState<ActiveTab>("items");
  const [projectId, setProjectId] = useState<string>("");

  // Filter states
  const [search, setSearch] = useState("");
  const [itemTypeFilter, setItemTypeFilter] = useState<"All" | "Consumable" | "Non-Consumable">("All");
  const [itemFilter, setItemFilter] = useState<string>("All");
  const [ledgerTxnTypeFilter, setLedgerTxnTypeFilter] = useState<"All" | "IN" | "OUT">("All");
  const [fundsFlowFilter, setFundsFlowFilter] = useState<"All" | "IN" | "OUT">("All");

  // Pagination states
  const [itemsPage, setItemsPage] = useState(1);
  const [stockInPage, setStockInPage] = useState(1);
  const [stockOutPage, setStockOutPage] = useState(1);
  const [ledgerPage, setLedgerPage] = useState(1);
  const [fundsPage, setFundsPage] = useState(1);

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
    else if (table === "stockIn") setStockInPage(1);
    else if (table === "stockOut") setStockOutPage(1);
    else if (table === "ledger") setLedgerPage(1);
    else if (table === "funds") setFundsPage(1);
  };

  const renderSortIcon = (table: string, key: string) => {
    if (!sortConfig || sortConfig.table !== table || sortConfig.key !== key) {
      return (
        <i className="mgc_unfold_more_line text-xs text-slate-400 opacity-60 ms-1" />
      );
    }
    return sortConfig.direction === "asc" ? (
      <i className="mgc_arrow_up_line text-xs text-primary ms-1" />
    ) : (
      <i className="mgc_arrow_down_line text-xs text-primary ms-1" />
    );
  };

  useEffect(() => {
    void fetchProjectInventory();
  }, [fetchProjectInventory]);

  useEffect(() => {
    const selected = projectInventory?.selectedProjectId || "";
    if (selected && selected !== projectId) {
      setProjectId(selected);
    }
  }, [projectInventory?.selectedProjectId, projectId]);

  const selectedProject = useMemo(
    () =>
      (projectInventory?.projects || []).find(
        (project) => project.project_id === projectId,
      ),
    [projectInventory?.projects, projectId],
  );

  const handleProjectChange = async (value: string) => {
    setProjectId(value);
    setSearch("");
    setItemTypeFilter("All");
    setItemFilter("All");
    setLedgerTxnTypeFilter("All");
    setFundsFlowFilter("All");
    setItemsPage(1);
    setStockInPage(1);
    setStockOutPage(1);
    setLedgerPage(1);
    setFundsPage(1);
    await fetchProjectInventory(value);
  };

  const rawStockInRows = useMemo(() => projectInventory?.stockIn || [], [projectInventory?.stockIn]);
  const rawStockOutRows = useMemo(() => projectInventory?.stockOut || [], [projectInventory?.stockOut]);
  const rawLedgerRows = useMemo(() => projectInventory?.ledger || [
    ...rawStockInRows,
    ...rawStockOutRows,
  ], [projectInventory?.ledger, rawStockInRows, rawStockOutRows]);
  const rawFundRows = useMemo(() => projectInventory?.funds || [], [projectInventory?.funds]);

  // Distinct items catalogue derived from project transactions
  const rawProjectItems = useMemo(() => {
    const map = new Map<string, {
      key: string;
      item_name: string;
      item_kind: string;
      unit: string;
      total_in: number;
      total_out: number;
      current_stock: number;
      donor_names: Set<string>;
      reference_nos: Set<string>;
      last_date: string;
    }>();

    rawLedgerRows.forEach((row) => {
      const key = inventoryKey(row);
      const qty = Number(row.quantity || 0);
      const isOut = row.txn_type === "OUT";

      let existing = map.get(key);
      if (!existing) {
        existing = {
          key,
          item_name: row.item_name || "Unknown Item",
          item_kind: row.item_kind || "Consumable",
          unit: row.unit || "Pcs",
          total_in: 0,
          total_out: 0,
          current_stock: 0,
          donor_names: new Set<string>(),
          reference_nos: new Set<string>(),
          last_date: row.txn_date || "",
        };
        map.set(key, existing);
      }

      if (isOut) {
        existing.total_out += qty;
      } else {
        existing.total_in += qty;
      }
      existing.current_stock = existing.total_in - existing.total_out;

      if (row.donor_name) existing.donor_names.add(row.donor_name);
      if (row.reference_no) existing.reference_nos.add(row.reference_no);
      if (row.txn_date && (!existing.last_date || new Date(row.txn_date) > new Date(existing.last_date))) {
        existing.last_date = row.txn_date;
      }
    });

    return Array.from(map.values());
  }, [rawLedgerRows]);

  // List of unique item names for the item filter dropdown
  const uniqueItemOptions = useMemo(() => {
    const names = new Set<string>();
    rawLedgerRows.forEach((r) => {
      if (r.item_name) names.add(r.item_name);
    });
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [rawLedgerRows]);

  const currentQtyByItem = useMemo(() => {
    const totals = new Map<string, number>();
    rawLedgerRows.forEach((row) => {
      const qty = Number(row.quantity || 0);
      const signedQty = row.txn_type === "OUT" ? -qty : qty;
      const key = inventoryKey(row);
      totals.set(key, (totals.get(key) || 0) + signedQty);
    });
    return totals;
  }, [rawLedgerRows]);

  const availableForRow = (row: {
    donation_item_id?: number | string;
    item_name?: string;
    item_kind?: string;
    unit?: string;
  }) => Math.max(0, currentQtyByItem.get(inventoryKey(row)) || 0);

  // Compute ledger with running balance
  const rawLedgerWithBalance = useMemo(() => {
    const balances = new Map<string, number>();
    const ascendingRows = [...rawLedgerRows].sort(
      (a, b) =>
        new Date(a.txn_date || "").getTime() -
          new Date(b.txn_date || "").getTime() || Number(a.id) - Number(b.id),
    );

    const rowsWithBalance = ascendingRows.map((row) => {
      const key = inventoryKey(row);
      const signedQty =
        row.txn_type === "OUT"
          ? -Number(row.quantity || 0)
          : Number(row.quantity || 0);
      const balanceAfter = (balances.get(key) || 0) + signedQty;
      balances.set(key, balanceAfter);
      return { ...row, balance_after: balanceAfter };
    });

    return rowsWithBalance.sort(
      (a, b) =>
        new Date(b.txn_date || "").getTime() -
          new Date(a.txn_date || "").getTime() || Number(b.id) - Number(a.id),
    );
  }, [rawLedgerRows]);

  // Filter Helper
  const matchesFilter = (
    item_name?: string,
    item_kind?: string,
    donor_name?: string,
    reference_no?: string,
    remarks?: string,
  ) => {
    const q = search.trim().toLowerCase();
    if (q) {
      const matched =
        String(item_name || "").toLowerCase().includes(q) ||
        String(item_kind || "").toLowerCase().includes(q) ||
        String(donor_name || "").toLowerCase().includes(q) ||
        String(reference_no || "").toLowerCase().includes(q) ||
        String(remarks || "").toLowerCase().includes(q);
      if (!matched) return false;
    }

    if (itemTypeFilter !== "All") {
      const kind = String(item_kind || "").toLowerCase();
      if (itemTypeFilter === "Consumable" && kind !== "consumable") return false;
      if (itemTypeFilter === "Non-Consumable" && (kind === "consumable" || kind === "finance")) return false;
    }

    if (itemFilter !== "All") {
      if (String(item_name || "").toLowerCase() !== itemFilter.toLowerCase()) return false;
    }

    return true;
  };

  // 1. Filtered Items Tab Rows
  const filteredItems = useMemo(() => {
    return rawProjectItems.filter((item) =>
      matchesFilter(
        item.item_name,
        item.item_kind,
        Array.from(item.donor_names).join(" "),
        Array.from(item.reference_nos).join(" "),
      ),
    );
  }, [rawProjectItems, search, itemTypeFilter, itemFilter]);

  // 2. Filtered Stock In Rows
  const filteredStockIn = useMemo(() => {
    return rawStockInRows.filter((row) =>
      matchesFilter(
        row.item_name,
        row.item_kind,
        row.donor_name,
        row.reference_no,
        row.remarks,
      ),
    );
  }, [rawStockInRows, search, itemTypeFilter, itemFilter]);

  // 3. Filtered Stock Out Rows
  const filteredStockOut = useMemo(() => {
    return rawStockOutRows.filter((row) =>
      matchesFilter(
        row.item_name,
        row.item_kind,
        row.donor_name,
        row.reference_no,
        row.remarks,
      ),
    );
  }, [rawStockOutRows, search, itemTypeFilter, itemFilter]);

  // 4. Filtered Ledger Rows
  const filteredLedger = useMemo(() => {
    return rawLedgerWithBalance.filter((row) => {
      if (ledgerTxnTypeFilter !== "All") {
        if (row.txn_type !== ledgerTxnTypeFilter) return false;
      }
      return matchesFilter(
        row.item_name,
        row.item_kind,
        row.donor_name,
        row.reference_no,
        row.remarks,
      );
    });
  }, [rawLedgerWithBalance, search, itemTypeFilter, itemFilter, ledgerTxnTypeFilter]);

  // 5. Filtered Fund Rows
  const filteredFunds = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rawFundRows.filter((row) => {
      if (fundsFlowFilter !== "All") {
        const flow = row.txn_type || "IN";
        if (flow !== fundsFlowFilter) return false;
      }
      if (!q) return true;
      return (
        String(row.party_name || row.donor_name || "").toLowerCase().includes(q) ||
        String(row.reference_no || row.donation_no || "").toLowerCase().includes(q) ||
        String(row.description || "").toLowerCase().includes(q) ||
        String(row.fund_source || "").toLowerCase().includes(q) ||
        String(row.payment_mode || "").toLowerCase().includes(q) ||
        String(row.status || row.payment_status || "").toLowerCase().includes(q) ||
        String(row.amount_in || "").includes(q) ||
        String(row.amount_out || "").includes(q) ||
        String(row.amount || "").includes(q)
      );
    });
  }, [rawFundRows, search, fundsFlowFilter]);

  // Dynamic Summaries
  const itemsTotalStockQty = useMemo(
    () => filteredItems.reduce((acc, it) => acc + Math.max(0, it.current_stock), 0),
    [filteredItems],
  );

  const itemsTotalInQty = useMemo(
    () => filteredItems.reduce((acc, it) => acc + Number(it.total_in || 0), 0),
    [filteredItems],
  );

  const stockInTotalQty = useMemo(
    () => filteredStockIn.reduce((acc, it) => acc + Number(it.quantity || 0), 0),
    [filteredStockIn],
  );

  const stockOutTotalQty = useMemo(
    () => filteredStockOut.reduce((acc, it) => acc + Number(it.quantity || 0), 0),
    [filteredStockOut],
  );

  const ledgerSummary = useMemo(() => {
    let totalIn = 0;
    let totalOut = 0;
    filteredLedger.forEach((row) => {
      const q = Number(row.quantity || 0);
      if (row.txn_type === "IN") totalIn += q;
      else if (row.txn_type === "OUT") totalOut += q;
    });
    return {
      totalIn,
      totalOut,
      netMoved: totalIn - totalOut,
      count: filteredLedger.length,
    };
  }, [filteredLedger]);

  const fundsSummary = useMemo(() => {
    let totalIn = 0;
    let totalOut = 0;
    let reservedSpent = 0;
    let generalSpent = 0;
    filteredFunds.forEach((row) => {
      if (row.txn_type === "IN") {
        totalIn += Number(row.amount_in ?? row.amount ?? 0);
      } else if (row.txn_type === "OUT") {
        const out = Number(row.amount_out ?? row.amount ?? 0);
        totalOut += out;
        if (row.fund_source === "General Fund") {
          generalSpent += out;
        } else {
          reservedSpent += out;
        }
      } else {
        totalIn += Number(row.amount ?? 0);
      }
    });
    return {
      totalIn,
      totalOut,
      reservedSpent,
      generalSpent,
      netBalance: totalIn - reservedSpent,
      count: filteredFunds.length,
    };
  }, [filteredFunds]);

  // Sorting Handler
  const sortedItems = useMemo(() => {
    if (!sortConfig || sortConfig.table !== "items") return filteredItems;
    const { key, direction } = sortConfig;
    return [...filteredItems].sort((a: any, b: any) => {
      const valA = a[key];
      const valB = b[key];
      if (typeof valA === "number" && typeof valB === "number") {
        return direction === "asc" ? valA - valB : valB - valA;
      }
      return direction === "asc"
        ? String(valA || "").localeCompare(String(valB || ""))
        : String(valB || "").localeCompare(String(valA || ""));
    });
  }, [filteredItems, sortConfig]);

  const sortedStockIn = useMemo(() => {
    if (!sortConfig || sortConfig.table !== "stockIn") return filteredStockIn;
    const { key, direction } = sortConfig;
    return [...filteredStockIn].sort((a: any, b: any) => {
      const valA = a[key];
      const valB = b[key];
      if (key === "txn_date") {
        const timeA = new Date(valA || 0).getTime();
        const timeB = new Date(valB || 0).getTime();
        return direction === "asc" ? timeA - timeB : timeB - timeA;
      }
      if (typeof valA === "number" && typeof valB === "number") {
        return direction === "asc" ? valA - valB : valB - valA;
      }
      return direction === "asc"
        ? String(valA || "").localeCompare(String(valB || ""))
        : String(valB || "").localeCompare(String(valA || ""));
    });
  }, [filteredStockIn, sortConfig]);

  const sortedStockOut = useMemo(() => {
    if (!sortConfig || sortConfig.table !== "stockOut") return filteredStockOut;
    const { key, direction } = sortConfig;
    return [...filteredStockOut].sort((a: any, b: any) => {
      const valA = a[key];
      const valB = b[key];
      if (key === "txn_date") {
        const timeA = new Date(valA || 0).getTime();
        const timeB = new Date(valB || 0).getTime();
        return direction === "asc" ? timeA - timeB : timeB - timeA;
      }
      if (typeof valA === "number" && typeof valB === "number") {
        return direction === "asc" ? valA - valB : valB - valA;
      }
      return direction === "asc"
        ? String(valA || "").localeCompare(String(valB || ""))
        : String(valB || "").localeCompare(String(valA || ""));
    });
  }, [filteredStockOut, sortConfig]);

  const sortedLedger = useMemo(() => {
    if (!sortConfig || sortConfig.table !== "ledger") return filteredLedger;
    const { key, direction } = sortConfig;
    return [...filteredLedger].sort((a: any, b: any) => {
      const valA = a[key];
      const valB = b[key];
      if (key === "txn_date") {
        const timeA = new Date(valA || 0).getTime();
        const timeB = new Date(valB || 0).getTime();
        return direction === "asc" ? timeA - timeB : timeB - timeA;
      }
      if (typeof valA === "number" && typeof valB === "number") {
        return direction === "asc" ? valA - valB : valB - valA;
      }
      return direction === "asc"
        ? String(valA || "").localeCompare(String(valB || ""))
        : String(valB || "").localeCompare(String(valA || ""));
    });
  }, [filteredLedger, sortConfig]);

  const sortedFunds = useMemo(() => {
    if (!sortConfig || sortConfig.table !== "funds") return filteredFunds;
    const { key, direction } = sortConfig;
    return [...filteredFunds].sort((a: any, b: any) => {
      const valA = a[key];
      const valB = b[key];
      if (key === "txn_date" || key === "donation_date") {
        const timeA = new Date(valA || a.txn_date || a.donation_date || 0).getTime();
        const timeB = new Date(valB || b.txn_date || b.donation_date || 0).getTime();
        return direction === "asc" ? timeA - timeB : timeB - timeA;
      }
      if (typeof valA === "number" && typeof valB === "number") {
        return direction === "asc" ? valA - valB : valB - valA;
      }
      return direction === "asc"
        ? String(valA || "").localeCompare(String(valB || ""))
        : String(valB || "").localeCompare(String(valA || ""));
    });
  }, [filteredFunds, sortConfig]);

  // Paginated Rows
  const itemsPagination = paginateRows(sortedItems, itemsPage);
  const stockInPagination = paginateRows(sortedStockIn, stockInPage);
  const stockOutPagination = paginateRows(sortedStockOut, stockOutPage);
  const ledgerPagination = paginateRows(sortedLedger, ledgerPage);
  const fundsPagination = paginateRows(sortedFunds, fundsPage);

  const reservedUtilized =
    projectInventory?.fundSummary?.reserved_utilized ??
    Math.min(
      Number(projectInventory?.fundSummary?.total_received || 0),
      Number(projectInventory?.fundSummary?.total_spent || 0),
    );
  const generalFundUsed = projectInventory?.fundSummary?.general_fund_used || 0;

  const handleResetFilters = () => {
    setSearch("");
    setItemTypeFilter("All");
    setItemFilter("All");
    setLedgerTxnTypeFilter("All");
    setFundsFlowFilter("All");
    setItemsPage(1);
    setStockInPage(1);
    setStockOutPage(1);
    setLedgerPage(1);
    setFundsPage(1);
  };

  const setActiveTabAndClearSort = (tab: ActiveTab) => {
    setActiveTab(tab);
    setSortConfig(null);
  };

  return (
    <div>
      <PageBreadcrumb
        title="Project Inventory"
        name="Project Inventory"
        breadCrumbItems={["Apps", "Projects"]}
      />

      {/* Project Selector Card */}
      <div className="mt-6 card p-5 mb-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Project-Specific Stock & Funds
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Restricted in-kind and monetary donations only
            </p>
          </div>
          <div className="w-full md:w-80">
            <select
              value={projectId}
              onChange={(event) => void handleProjectChange(event.target.value)}
              className="form-select w-full text-sm font-medium"
            >
              {(projectInventory?.projects || []).map((project) => (
                <option key={project.project_id} value={project.project_id}>
                  {project.project_name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Top Stat Cards */}
      <div className="grid lg:grid-cols-4 md:grid-cols-2 grid-cols-1 gap-4 mb-4 items-stretch">
        <div className="card border-l-4 border-blue-500 p-4 h-full flex flex-col justify-center">
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1 font-medium uppercase tracking-wider">
            Selected Project
          </p>
          <p className="text-base font-bold text-slate-800 dark:text-white leading-snug break-words">
            {selectedProject?.project_name || "-"}
          </p>
        </div>
        <div className="card border-l-4 border-emerald-500 p-4 h-full flex flex-col justify-center">
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1 font-medium uppercase tracking-wider">
            Restricted Stock In
          </p>
          <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {rawStockInRows.length} <span className="text-xs font-normal text-slate-500">entries</span>
          </p>
        </div>
        <div className="card border-l-4 border-amber-500 p-4 h-full flex flex-col justify-center">
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1 font-medium uppercase tracking-wider">
            Project Funds Balance
          </p>
          <p className="text-xl font-bold text-slate-800 dark:text-white">
            {formatCurrency(projectInventory?.fundSummary?.balance)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Reserved used: {formatCurrency(reservedUtilized)}
          </p>
        </div>
        <div className="card border-l-4 border-cyan-500 p-4 h-full flex flex-col justify-center">
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1 font-medium uppercase tracking-wider">
            General NGO Used
          </p>
          <p className="text-xl font-bold text-slate-800 dark:text-white">
            {formatCurrency(generalFundUsed)}
          </p>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="card mb-4 p-5">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["items", "Stock Items", "mgc_box_3_line"],
              ["stockIn", "Stock In", "mgc_arrow_down_circle_line"],
              ["stockOut", "Stock Out", "mgc_arrow_up_circle_line"],
              ["ledger", "Ledger", "mgc_file_check_line"],
              ["funds", "Project Funds", "mgc_bank_line"],
            ] as const
          ).map(([key, label, icon]) => (
            <button
              key={key}
              type="button"
              onClick={() => setActiveTabAndClearSort(key)}
              className={`btn text-sm font-medium flex items-center gap-2 whitespace-nowrap transition-colors ${
                activeTab === key
                  ? "bg-primary text-white shadow"
                  : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
              }`}
            >
              <i className={`${icon} text-base`} />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Filter Toolbar & Summary Strip */}
      <div className="card p-4 mb-4">
        <div className="flex flex-wrap items-center gap-3">
          {/* Search */}
          <div className="relative flex-1 min-w-[200px]">
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setItemsPage(1);
                setStockInPage(1);
                setStockOutPage(1);
                setLedgerPage(1);
                setFundsPage(1);
              }}
              className="form-input w-full pe-10 text-sm"
              placeholder={
                activeTab === "funds"
                  ? "Search by donor, party, ref, desc, mode..."
                  : "Search by item, donor, ref, remarks..."
              }
            />
            <span className="absolute inset-y-0 end-3 flex items-center text-slate-400">
              <i className="mgc_search_line text-lg" />
            </span>
          </div>

          {/* Item Filter Dropdown - for stock tabs */}
          {activeTab !== "funds" && (
            <div className="w-full sm:w-56">
              <select
                value={itemFilter}
                onChange={(e) => {
                  setItemFilter(e.target.value);
                  setItemsPage(1);
                  setStockInPage(1);
                  setStockOutPage(1);
                  setLedgerPage(1);
                }}
                className="form-select text-sm w-full"
              >
                <option value="All">All Items</option>
                {uniqueItemOptions.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Item Type Filter Dropdown - for stock tabs */}
          {activeTab !== "funds" && (
            <div className="w-full sm:w-44">
              <select
                value={itemTypeFilter}
                onChange={(e) => {
                  setItemTypeFilter(e.target.value as "All" | "Consumable" | "Non-Consumable");
                  setItemsPage(1);
                  setStockInPage(1);
                  setStockOutPage(1);
                  setLedgerPage(1);
                }}
                className="form-select text-sm w-full"
              >
                <option value="All">All Types</option>
                <option value="Consumable">Consumable</option>
                <option value="Non-Consumable">Non-Consumable</option>
              </select>
            </div>
          )}

          {/* Ledger Movement Type (IN / OUT) filter - shown when on Ledger tab */}
          {activeTab === "ledger" && (
            <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded">
              {(["All", "IN", "OUT"] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => {
                    setLedgerTxnTypeFilter(type);
                    setLedgerPage(1);
                  }}
                  className={`px-3 py-1 text-xs font-semibold rounded transition-colors ${
                    ledgerTxnTypeFilter === type
                      ? type === "IN"
                        ? "bg-emerald-600 text-white shadow-sm"
                        : type === "OUT"
                        ? "bg-rose-600 text-white shadow-sm"
                        : "bg-primary text-white shadow-sm"
                      : "text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                  }`}
                >
                  {type === "All" ? "All Movements" : type === "IN" ? "IN (Stock In)" : "OUT (Stock Out)"}
                </button>
              ))}
            </div>
          )}

          {/* Funds Flow (IN / OUT) filter - shown when on Funds tab */}
          {activeTab === "funds" && (
            <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded">
              {(["All", "IN", "OUT"] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => {
                    setFundsFlowFilter(type);
                    setFundsPage(1);
                  }}
                  className={`px-3 py-1 text-xs font-semibold rounded transition-colors ${
                    fundsFlowFilter === type
                      ? type === "IN"
                        ? "bg-emerald-600 text-white shadow-sm"
                        : type === "OUT"
                        ? "bg-rose-600 text-white shadow-sm"
                        : "bg-primary text-white shadow-sm"
                      : "text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                  }`}
                >
                  {type === "All" ? "All Funds" : type === "IN" ? "Funds In (Donations)" : "Funds Out (Expenses)"}
                </button>
              ))}
            </div>
          )}

          {/* Reset Button */}
          <button
            type="button"
            onClick={handleResetFilters}
            className="btn bg-dark/20 text-sm font-medium text-slate-800 dark:text-slate-200 hover:text-white hover:bg-dark whitespace-nowrap"
          >
            Reset
          </button>
        </div>

        {/* Dynamic Summary Strip */}
        <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-4">
            {activeTab === "items" && (
              <>
                <span className="text-slate-500 dark:text-slate-400">
                  Total Stock In Quantity: <strong className="text-emerald-600 dark:text-emerald-400 text-sm font-bold">+{fmtNumber(itemsTotalInQty)}</strong> units
                </span>
                <span className="text-slate-300 dark:text-slate-700">|</span>
                <span className="text-slate-500 dark:text-slate-400">
                  Total Current Stock Quantity: <strong className="text-primary text-sm font-bold">{fmtNumber(itemsTotalStockQty)}</strong> units
                </span>
                <span className="text-slate-300 dark:text-slate-700">|</span>
                <span className="text-slate-500 dark:text-slate-400">
                  Total Unique Items: <span className="font-semibold text-slate-700 dark:text-slate-300">{filteredItems.length}</span>
                </span>
              </>
            )}

            {activeTab === "stockIn" && (
              <>
                <span className="text-slate-500 dark:text-slate-400">
                  Total Current Stock Quantity: <strong className="text-emerald-600 dark:text-emerald-400 text-sm font-bold">{fmtNumber(itemsTotalStockQty)}</strong> units
                </span>
                <span className="text-slate-300 dark:text-slate-700">|</span>
                <span className="text-slate-500 dark:text-slate-400">
                  Total Receipts: <span className="font-semibold text-slate-700 dark:text-slate-300">{filteredStockIn.length}</span>
                </span>
              </>
            )}

            {activeTab === "stockOut" && (
              <>
                <span className="text-slate-500 dark:text-slate-400">
                  Total Stock Out Quantity: <strong className="text-rose-600 dark:text-rose-400 text-sm font-bold">-{fmtNumber(stockOutTotalQty)}</strong> units
                </span>
                <span className="text-slate-300 dark:text-slate-700">|</span>
                <span className="text-slate-500 dark:text-slate-400">
                  Total Issues: <span className="font-semibold text-slate-700 dark:text-slate-300">{filteredStockOut.length}</span>
                </span>
              </>
            )}

            {activeTab === "ledger" && (
              <>
                <span className="text-slate-500 dark:text-slate-400">
                  Total IN: <strong className="text-emerald-600 dark:text-emerald-400 text-sm font-bold">+{fmtNumber(ledgerSummary.totalIn)}</strong>
                </span>
                <span className="text-slate-300 dark:text-slate-700">|</span>
                <span className="text-slate-500 dark:text-slate-400">
                  Total OUT: <strong className="text-rose-600 dark:text-rose-400 text-sm font-bold">-{fmtNumber(ledgerSummary.totalOut)}</strong>
                </span>
                <span className="text-slate-300 dark:text-slate-700">|</span>
                <span className="text-slate-500 dark:text-slate-400">
                  Net Moved: <strong className="text-primary text-sm font-bold">{fmtNumber(ledgerSummary.netMoved)}</strong>
                </span>
              </>
            )}

            {activeTab === "funds" && (
              <>
                <span className="text-slate-500 dark:text-slate-400">
                  Total Funds In: <strong className="text-emerald-600 dark:text-emerald-400 text-sm font-bold">+{formatCurrency(fundsSummary.totalIn)}</strong>
                </span>
                <span className="text-slate-300 dark:text-slate-700">|</span>
                <span className="text-slate-500 dark:text-slate-400">
                  Reserved Spent: <strong className="text-rose-600 dark:text-rose-400 text-sm font-bold">-{formatCurrency(fundsSummary.reservedSpent)}</strong>
                </span>
                <span className="text-slate-300 dark:text-slate-700">|</span>
                <span className="text-slate-500 dark:text-slate-400">
                  General NGO Used: <strong className="text-cyan-600 dark:text-cyan-400 text-sm font-bold">{formatCurrency(fundsSummary.generalSpent)}</strong>
                </span>
                <span className="text-slate-300 dark:text-slate-700">|</span>
                  <span className="text-slate-500 dark:text-slate-400">
                    Current Balance: <strong className="text-primary text-sm font-bold">{formatCurrency(projectInventory?.fundSummary?.balance)}</strong>
                  </span>
              </>
            )}

            {activeTab !== "funds" && itemFilter !== "All" && (
              <>
                <span className="text-slate-300 dark:text-slate-700">|</span>
                <span className="text-slate-500 dark:text-slate-400">
                  Item: <span className="font-semibold text-primary">{itemFilter}</span>
                </span>
              </>
            )}
            {activeTab !== "funds" && itemTypeFilter !== "All" && (
              <>
                <span className="text-slate-300 dark:text-slate-700">|</span>
                <span className="text-slate-500 dark:text-slate-400">
                  Type: <span className="font-semibold text-primary">{itemTypeFilter}</span>
                </span>
              </>
            )}
            {activeTab === "funds" && fundsFlowFilter !== "All" && (
              <>
                <span className="text-slate-300 dark:text-slate-700">|</span>
                <span className="text-slate-500 dark:text-slate-400">
                  Flow: <span className="font-semibold text-primary">{fundsFlowFilter === "IN" ? "Funds In" : "Funds Out"}</span>
                </span>
              </>
            )}
          </div>

          <div className="text-slate-500 dark:text-slate-400">
            Matching Records:{" "}
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              {activeTab === "items"
                ? filteredItems.length
                : activeTab === "stockIn"
                ? filteredStockIn.length
                : activeTab === "stockOut"
                ? filteredStockOut.length
                : activeTab === "ledger"
                ? filteredLedger.length
                : filteredFunds.length}
            </span>
          </div>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="card overflow-hidden">
        {loading && !projectInventory ? (
          <div className="flex justify-center items-center h-64">
            <Preloader />
          </div>
        ) : (
          <>
            {/* 1. STOCK ITEMS TAB */}
            {activeTab === "items" && (
              <div className="overflow-x-auto">
                <table className="w-full divide-y divide-slate-200 dark:divide-slate-700">
                  <thead className="bg-slate-50 dark:bg-slate-900">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 w-16">
                        SL NO
                      </th>
                      <th
                        onClick={() => handleSort("items", "item_name")}
                        className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer hover:text-primary"
                      >
                        Item Name {renderSortIcon("items", "item_name")}
                      </th>
                      <th
                        onClick={() => handleSort("items", "item_kind")}
                        className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer hover:text-primary"
                      >
                        Item Type {renderSortIcon("items", "item_kind")}
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Unit
                      </th>
                      <th
                        onClick={() => handleSort("items", "total_in")}
                        className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer hover:text-primary"
                      >
                        Total Received {renderSortIcon("items", "total_in")}
                      </th>
                      <th
                        onClick={() => handleSort("items", "total_out")}
                        className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer hover:text-primary"
                      >
                        Total Issued {renderSortIcon("items", "total_out")}
                      </th>
                      <th
                        onClick={() => handleSort("items", "current_stock")}
                        className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer hover:text-primary"
                      >
                        Current Stock Available {renderSortIcon("items", "current_stock")}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                    {itemsPagination.rows.length ? (
                      itemsPagination.rows.map((row, idx) => (
                        <tr key={row.key} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                          <td className="px-4 py-3.5 text-sm text-slate-500">
                            {itemsPagination.startIndex + idx + 1}
                          </td>
                          <td className="px-4 py-3.5 text-sm font-semibold text-primary">
                            {row.item_name}
                          </td>
                          <td className="px-4 py-3.5 text-sm text-slate-600 dark:text-slate-300">
                            {row.item_kind}
                          </td>
                          <td className="px-4 py-3.5 text-sm text-slate-500">
                            {row.unit}
                          </td>
                          <td className="px-4 py-3.5 text-sm font-medium text-slate-700 dark:text-slate-300">
                            {fmtNumber(row.total_in)} {row.unit}
                          </td>
                          <td className="px-4 py-3.5 text-sm font-medium text-slate-700 dark:text-slate-300">
                            {fmtNumber(row.total_out)} {row.unit}
                          </td>
                          <td className="px-4 py-3.5 text-sm font-bold text-emerald-600 dark:text-emerald-400">
                            {fmtNumber(row.current_stock)} {row.unit}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={7} className="py-12 text-center text-slate-400">
                          No project-specific items found matching your filters.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* 2. STOCK IN TAB */}
            {activeTab === "stockIn" && (
              <div className="overflow-x-auto">
                <table className="w-full divide-y divide-slate-200 dark:divide-slate-700">
                  <thead className="bg-slate-50 dark:bg-slate-900">
                    <tr>
                      <th
                        onClick={() => handleSort("stockIn", "txn_date")}
                        className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer hover:text-primary"
                      >
                        Date {renderSortIcon("stockIn", "txn_date")}
                      </th>
                      <th
                        onClick={() => handleSort("stockIn", "item_name")}
                        className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer hover:text-primary"
                      >
                        Item {renderSortIcon("stockIn", "item_name")}
                      </th>
                      <th
                        onClick={() => handleSort("stockIn", "item_kind")}
                        className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer hover:text-primary"
                      >
                        Type {renderSortIcon("stockIn", "item_kind")}
                      </th>
                      <th
                        onClick={() => handleSort("stockIn", "quantity")}
                        className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer hover:text-primary"
                      >
                        Qty {renderSortIcon("stockIn", "quantity")}
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Available
                      </th>
                      <th
                        onClick={() => handleSort("stockIn", "donor_name")}
                        className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer hover:text-primary"
                      >
                        Donor {renderSortIcon("stockIn", "donor_name")}
                      </th>
                      <th
                        onClick={() => handleSort("stockIn", "reference_no")}
                        className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer hover:text-primary"
                      >
                        Ref {renderSortIcon("stockIn", "reference_no")}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                    {stockInPagination.rows.length ? (
                      stockInPagination.rows.map((row) => (
                        <tr key={row.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                          <td className="px-4 py-3.5 text-sm text-slate-600 dark:text-slate-300">
                            {fmtDate(row.txn_date)}
                          </td>
                          <td className="px-4 py-3.5 text-sm font-semibold text-primary">
                            {row.item_name || "-"}
                          </td>
                          <td className="px-4 py-3.5 text-sm text-slate-600 dark:text-slate-300">
                            {row.item_kind || "-"}
                          </td>
                          <td className="px-4 py-3.5 text-sm font-medium text-emerald-600 dark:text-emerald-400">
                            +{fmtNumber(row.quantity)} {row.unit || ""}
                          </td>
                          <td className="px-4 py-3.5 text-sm font-bold text-slate-800 dark:text-slate-200">
                            {fmtNumber(availableForRow(row))} {row.unit || ""}
                          </td>
                          <td className="px-4 py-3.5 text-sm text-slate-600 dark:text-slate-300">
                            {row.donor_name || "-"}
                          </td>
                          <td className="px-4 py-3.5 text-sm text-slate-500">
                            {row.reference_no || "-"}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={7} className="py-12 text-center text-slate-400">
                          No project-specific stock in records found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* 3. STOCK OUT TAB */}
            {activeTab === "stockOut" && (
              <div className="overflow-x-auto">
                <table className="w-full divide-y divide-slate-200 dark:divide-slate-700">
                  <thead className="bg-slate-50 dark:bg-slate-900">
                    <tr>
                      <th
                        onClick={() => handleSort("stockOut", "txn_date")}
                        className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer hover:text-primary"
                      >
                        Date {renderSortIcon("stockOut", "txn_date")}
                      </th>
                      <th
                        onClick={() => handleSort("stockOut", "item_name")}
                        className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer hover:text-primary"
                      >
                        Item {renderSortIcon("stockOut", "item_name")}
                      </th>
                      <th
                        onClick={() => handleSort("stockOut", "item_kind")}
                        className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer hover:text-primary"
                      >
                        Type {renderSortIcon("stockOut", "item_kind")}
                      </th>
                      <th
                        onClick={() => handleSort("stockOut", "quantity")}
                        className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer hover:text-primary"
                      >
                        Qty {renderSortIcon("stockOut", "quantity")}
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Available
                      </th>
                      <th
                        onClick={() => handleSort("stockOut", "remarks")}
                        className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer hover:text-primary"
                      >
                        Remarks {renderSortIcon("stockOut", "remarks")}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                    {stockOutPagination.rows.length ? (
                      stockOutPagination.rows.map((row) => (
                        <tr key={row.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                          <td className="px-4 py-3.5 text-sm text-slate-600 dark:text-slate-300">
                            {fmtDate(row.txn_date)}
                          </td>
                          <td className="px-4 py-3.5 text-sm font-semibold text-primary">
                            {row.item_name || "-"}
                          </td>
                          <td className="px-4 py-3.5 text-sm text-slate-600 dark:text-slate-300">
                            {row.item_kind || "-"}
                          </td>
                          <td className="px-4 py-3.5 text-sm font-medium text-rose-600 dark:text-rose-400">
                            -{fmtNumber(row.quantity)} {row.unit || ""}
                          </td>
                          <td className="px-4 py-3.5 text-sm font-bold text-slate-800 dark:text-slate-200">
                            {fmtNumber(availableForRow(row))} {row.unit || ""}
                          </td>
                          <td className="px-4 py-3.5 text-sm text-slate-500">
                            {row.remarks || "-"}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-slate-400">
                          No project-specific stock out records found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* 4. LEDGER TAB */}
            {activeTab === "ledger" && (
              <div className="overflow-x-auto">
                <table className="w-full divide-y divide-slate-200 dark:divide-slate-700">
                  <thead className="bg-slate-50 dark:bg-slate-900">
                    <tr>
                      <th
                        onClick={() => handleSort("ledger", "txn_date")}
                        className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer hover:text-primary"
                      >
                        Date {renderSortIcon("ledger", "txn_date")}
                      </th>
                      <th
                        onClick={() => handleSort("ledger", "item_name")}
                        className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer hover:text-primary"
                      >
                        Item {renderSortIcon("ledger", "item_name")}
                      </th>
                      <th
                        onClick={() => handleSort("ledger", "txn_type")}
                        className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer hover:text-primary"
                      >
                        Direction {renderSortIcon("ledger", "txn_type")}
                      </th>
                      <th
                        onClick={() => handleSort("ledger", "item_kind")}
                        className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer hover:text-primary"
                      >
                        Type {renderSortIcon("ledger", "item_kind")}
                      </th>
                      <th
                        onClick={() => handleSort("ledger", "quantity")}
                        className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer hover:text-primary"
                      >
                        Qty {renderSortIcon("ledger", "quantity")}
                      </th>
                      <th
                        onClick={() => handleSort("ledger", "balance_after")}
                        className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer hover:text-primary"
                      >
                        Balance After {renderSortIcon("ledger", "balance_after")}
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Party / Ref
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                    {ledgerPagination.rows.length ? (
                      ledgerPagination.rows.map((row) => {
                        const isIn = row.txn_type === "IN";
                        return (
                          <tr key={`${row.txn_type}-${row.id}`} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                            <td className="px-4 py-3.5 text-sm text-slate-600 dark:text-slate-300">
                              {fmtDate(row.txn_date)}
                            </td>
                            <td className="px-4 py-3.5 text-sm font-semibold text-primary">
                              {row.item_name || "-"}
                            </td>
                            <td className="px-4 py-3.5 text-sm whitespace-nowrap">
                              <span
                                className={`inline-flex items-center px-2.5 py-1 rounded text-xs font-semibold ${
                                  isIn
                                    ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300"
                                    : "bg-rose-100 text-rose-800 dark:bg-rose-900/30 dark:text-rose-300"
                                }`}
                              >
                                {isIn ? "Stock In" : "Stock Out"}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 text-sm text-slate-600 dark:text-slate-300">
                              {row.item_kind || "-"}
                            </td>
                            <td className={`px-4 py-3.5 text-sm font-bold ${
                              isIn ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
                            }`}>
                              {isIn ? "+" : "-"}
                              {fmtNumber(row.quantity)} {row.unit || ""}
                            </td>
                            <td className="px-4 py-3.5 text-sm font-bold text-slate-800 dark:text-slate-200">
                              {fmtNumber((row as any).balance_after)} {row.unit || ""}
                            </td>
                            <td className="px-4 py-3.5 text-sm text-slate-500 truncate max-w-xs">
                              {row.donor_name || row.reference_no || row.remarks || "-"}
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={7} className="py-12 text-center text-slate-400">
                          No project-specific inventory ledger transactions found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* 5. FUNDS TAB */}
            {activeTab === "funds" && (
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
                        Date {renderSortIcon("funds", "txn_date")}
                      </th>
                      <th
                        onClick={() => handleSort("funds", "party_name")}
                        className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer hover:text-primary"
                      >
                        Party / Donor {renderSortIcon("funds", "party_name")}
                      </th>
                      <th
                        onClick={() => handleSort("funds", "reference_no")}
                        className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer hover:text-primary"
                      >
                        Reference # {renderSortIcon("funds", "reference_no")}
                      </th>
                      <th
                        onClick={() => handleSort("funds", "txn_type")}
                        className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer hover:text-primary"
                      >
                        Flow {renderSortIcon("funds", "txn_type")}
                      </th>
                      <th
                        onClick={() => handleSort("funds", "fund_source")}
                        className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer hover:text-primary"
                      >
                        Fund Source {renderSortIcon("funds", "fund_source")}
                      </th>
                      <th
                        onClick={() => handleSort("funds", "payment_mode")}
                        className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer hover:text-primary"
                      >
                        Payment Mode {renderSortIcon("funds", "payment_mode")}
                      </th>
                      <th
                        onClick={() => handleSort("funds", "amount_in")}
                        className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer hover:text-primary"
                      >
                        Funds In (+) {renderSortIcon("funds", "amount_in")}
                      </th>
                      <th
                        onClick={() => handleSort("funds", "amount_out")}
                        className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer hover:text-primary"
                      >
                        Funds Out (-) {renderSortIcon("funds", "amount_out")}
                      </th>
                      <th
                        onClick={() => handleSort("funds", "running_balance")}
                        className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer hover:text-primary"
                      >
                        Balance {renderSortIcon("funds", "running_balance")}
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                    {fundsPagination.rows.length ? (
                      fundsPagination.rows.map((row, idx) => {
                        const isOut = row.txn_type === "OUT";
                        const isIn = row.txn_type === "IN" || !row.txn_type;
                        const party = row.party_name || row.donor_name || "-";
                        const refNo = row.reference_no || row.donation_no || (row.id ? `#${row.id}` : "-");
                        const dateVal = row.txn_date || row.donation_date;
                        const inAmt = row.amount_in !== undefined ? Number(row.amount_in) : (isIn ? Number(row.amount || 0) : 0);
                        const outAmt = row.amount_out !== undefined ? Number(row.amount_out) : (isOut ? Number(row.amount || 0) : 0);
                        const balanceVal = row.running_balance !== undefined ? Number(row.running_balance) : Number(row.balance || 0);
                        const statusVal = row.status || row.payment_status || (isOut ? "Paid" : "Received");
                        const fundSource = row.fund_source || (isIn ? "Donation" : "Project Reserved Fund");

                        return (
                          <tr key={`${row.id || idx}-${refNo}`} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                            <td className="px-4 py-3.5 text-xs text-slate-500 font-medium">
                              {idx + 1 + (fundsPage - 1) * ITEMS_PER_PAGE}
                            </td>
                            <td className="px-4 py-3.5 text-sm text-slate-600 dark:text-slate-300 whitespace-nowrap">
                              {fmtDate(dateVal)}
                            </td>
                            <td className="px-4 py-3.5 text-sm">
                              <span className="font-semibold text-slate-800 dark:text-slate-200 block">
                                {party}
                              </span>
                              {row.description && (
                                <span className="text-xs text-slate-500 block truncate max-w-xs mt-0.5">
                                  {row.description}
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3.5 text-sm text-primary font-bold whitespace-nowrap">
                              {refNo}
                            </td>
                            <td className="px-4 py-3.5 text-sm whitespace-nowrap">
                              {isOut ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-800 dark:bg-rose-900/30 dark:text-rose-400">
                                  <i className="mgc_arrow_up_line text-xs" /> Funds Out
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400">
                                  <i className="mgc_arrow_down_line text-xs" /> Funds In
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3.5 text-sm whitespace-nowrap">
                              {fundSource === "General Fund" ? (
                                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-cyan-100 text-cyan-800 dark:bg-cyan-900/30 dark:text-cyan-300">
                                  General Fund
                                </span>
                              ) : fundSource === "Project Reserved Fund" ? (
                                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-300">
                                  Project Reserved
                                </span>
                              ) : (
                                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                                  {fundSource}
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3.5 text-sm text-slate-600 dark:text-slate-300 whitespace-nowrap">
                              {row.payment_mode || "Cash"}
                            </td>
                            <td className="px-4 py-3.5 text-sm text-right whitespace-nowrap">
                              {inAmt > 0 ? (
                                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                                  +{formatCurrency(inAmt)}
                                </span>
                              ) : (
                                <span className="text-slate-400">-</span>
                              )}
                            </td>
                            <td className="px-4 py-3.5 text-sm text-right whitespace-nowrap">
                              {outAmt > 0 ? (
                                <span className="font-bold text-rose-600 dark:text-rose-400">
                                  -{formatCurrency(outAmt)}
                                </span>
                              ) : (
                                <span className="text-slate-400">-</span>
                              )}
                            </td>
                            <td className="px-4 py-3.5 text-sm font-bold text-slate-900 dark:text-white text-right whitespace-nowrap">
                              {formatCurrency(balanceVal)}
                            </td>
                            <td className="px-4 py-3.5 text-sm whitespace-nowrap">
                              <span
                                className={`inline-flex px-2.5 py-1 rounded text-xs font-semibold ${statusBadgeClass(
                                  String(statusVal || "").toLowerCase(),
                                )}`}
                              >
                                {statusVal}
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={11} className="py-12 text-center text-slate-400">
                          No project-specific funds transactions found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination Controls */}
            <div className="p-4 border-t border-slate-200 dark:border-slate-700">
              {activeTab === "items" && (
                <PaginationControls
                  currentPage={itemsPage}
                  totalPages={itemsPagination.totalPages}
                  startIndex={itemsPagination.startIndex}
                  totalItems={filteredItems.length}
                  itemsPerPage={ITEMS_PER_PAGE}
                  onPageChange={setItemsPage}
                />
              )}
              {activeTab === "stockIn" && (
                <PaginationControls
                  currentPage={stockInPage}
                  totalPages={stockInPagination.totalPages}
                  startIndex={stockInPagination.startIndex}
                  totalItems={filteredStockIn.length}
                  itemsPerPage={ITEMS_PER_PAGE}
                  onPageChange={setStockInPage}
                />
              )}
              {activeTab === "stockOut" && (
                <PaginationControls
                  currentPage={stockOutPage}
                  totalPages={stockOutPagination.totalPages}
                  startIndex={stockOutPagination.startIndex}
                  totalItems={filteredStockOut.length}
                  itemsPerPage={ITEMS_PER_PAGE}
                  onPageChange={setStockOutPage}
                />
              )}
              {activeTab === "ledger" && (
                <PaginationControls
                  currentPage={ledgerPage}
                  totalPages={ledgerPagination.totalPages}
                  startIndex={ledgerPagination.startIndex}
                  totalItems={filteredLedger.length}
                  itemsPerPage={ITEMS_PER_PAGE}
                  onPageChange={setLedgerPage}
                />
              )}
              {activeTab === "funds" && (
                <PaginationControls
                  currentPage={fundsPage}
                  totalPages={fundsPagination.totalPages}
                  startIndex={fundsPagination.startIndex}
                  totalItems={filteredFunds.length}
                  itemsPerPage={ITEMS_PER_PAGE}
                  onPageChange={setFundsPage}
                />
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default ProjectInventoryPage;
