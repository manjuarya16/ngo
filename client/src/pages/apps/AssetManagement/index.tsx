import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageBreadcrumb } from "@/components";
import { useAssetStore } from "@/store/assetStore";
import { handleSuccessResponse, showConfirmDialog } from "@/utils/swalAlert";
import API from "@/config";
import ItemsTab from "./components/tabs/ItemsTab";
import AssetInTab from "./components/tabs/AssetInTab";
import AssetOutTab from "./components/tabs/AssetOutTab";
import LedgerTab from "./components/tabs/LedgerTab";
import {
  StatCard,
  buildCategoryOptions,
  Pagination,
} from "./components/helpers.tsx";
import type { AssetItem } from "@/interface/assetInterface";
import useModuleAccess from "@/hooks/useModuleAccess";

const fmtNumber = (value: number | string | null | undefined): string => {
  if (value == null || value === "") return "0";
  const num = Number(value);
  return Number.isNaN(num) ? "0" : num.toLocaleString("en-IN");
};

const ITEMS_PER_PAGE = 10;

const paginate = <T extends { id?: number | string; created_at?: string }>(
  rows: T[],
  page: number,
) => {
  const totalPages = Math.max(1, Math.ceil(rows.length / ITEMS_PER_PAGE));
  const startIndex = (page - 1) * ITEMS_PER_PAGE;
  return {
    totalPages,
    startIndex,
    rows: rows.slice(startIndex, startIndex + ITEMS_PER_PAGE),
  };
};

const TAB_CONFIG = [
  { key: "items" as const, label: "Items", icon: "mgc_box_3_line" },
  { key: "in" as const, label: "Asset In", icon: "mgc_arrow_down_circle_line" },
  { key: "out" as const, label: "Asset Out", icon: "mgc_arrow_up_circle_line" },
  { key: "ledger" as const, label: "Ledger", icon: "mgc_file_check_line" },
];

const AssetManagementApp = () => {
  const navigate = useNavigate();
  const {
    assetItems,
    assetItemsTotal,
    assetInRecords,
    assetOutRecords,
    assetLedger,
    assetItemSummary,
    assetStats,
    categories,
    loading,
    fetchAssetItemsPaginated,
    fetchAssetIn,
    fetchAssetOut,
    fetchAssetLedger,
    fetchAssetItemSummary,
    fetchCategories,
    deleteAssetItem,
  } = useAssetStore();

  const [activeTab, setActiveTab] = useState<"items" | "in" | "out" | "ledger">(
    "items",
  );
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [itemFilter, setItemFilter] = useState("All");
  const [ledgerTxnTypeFilter, setLedgerTxnTypeFilter] = useState<
    "All" | "IN" | "OUT"
  >("All");

  const [allItems, setAllItems] = useState<AssetItem[]>([]);
  const [itemsPage, setItemsPage] = useState(1);
  const [assetInPage, setAssetInPage] = useState(1);
  const [assetOutPage, setAssetOutPage] = useState(1);
  const [ledgerPage, setLedgerPage] = useState(1);
  const [showIssueForm, setShowIssueForm] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        const res = await API.get("/asset/items");
        setAllItems(res.data?.data || []);
      } catch {
        // ignore
      }
      await fetchAssetIn();
      await fetchAssetOut();
      await fetchAssetLedger();
      await fetchAssetItemSummary();
      await fetchCategories();
    })();
  }, []);

  const { can_add, can_update, can_delete } =
    useModuleAccess("asset-management");

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchAssetItemsPaginated(
        itemsPage,
        ITEMS_PER_PAGE,
        search,
        categoryFilter,
      );
    }, 300);
    return () => clearTimeout(timer);
  }, [itemsPage, search, categoryFilter]);

  /* stats - from backend global counts */
  const activeCount =
    assetStats?.activeItems ??
    assetItemSummary?.active_items ??
    allItems.filter((i) => i.status !== "Inactive" && i.status !== "I").length;
  const inactiveCount =
    assetStats?.inactiveItems ??
    (assetItemSummary
      ? Math.max(0, assetItemSummary.total_items - assetItemSummary.active_items)
      : null) ??
    allItems.filter((i) => i.status === "Inactive" || i.status === "I").length;

  const categoryOptions = useMemo(
    () => buildCategoryOptions(categories),
    [categories],
  );

  const categoryMap = useMemo(() => {
    const map: Record<string, string> = {};
    categories.forEach((c) => {
      map[String(c.id)] = c.name;
    });
    return map;
  }, [categories]);

  const itemOptions = useMemo(() => {
    const map = new Map<string, string>();
    allItems.forEach((i) => {
      if (i.id) map.set(String(i.id), `${i.code ? `[${i.code}] ` : ""}${i.name}`);
    });
    assetItems.forEach((i) => {
      if (i.id && !map.has(String(i.id))) {
        map.set(String(i.id), `${i.code ? `[${i.code}] ` : ""}${i.name}`);
      }
    });
    assetLedger.forEach((l) => {
      if (l.item_id && !map.has(String(l.item_id))) {
        map.set(
          String(l.item_id),
          `${l.item_code ? `[${l.item_code}] ` : ""}${l.item_name || `Item #${l.item_id}`}`,
        );
      }
    });
    return Array.from(map.entries()).map(([value, label]) => ({ value, label }));
  }, [allItems, assetItems, assetLedger]);

  // 1. Filtered Items
  const filteredItems = assetItems;

  // 2. Filtered Asset In
  const filteredAssetIn = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assetInRecords.filter((row) => {
      const matchCategory =
        categoryFilter === "All" ||
        String(row.category_id || "") === categoryFilter ||
        (row.category_name &&
          String(categoryMap[categoryFilter] || "")
            .toLowerCase()
            .includes(String(row.category_name).toLowerCase()));
      const matchItem =
        itemFilter === "All" ||
        String(row.item_id || "") === itemFilter ||
        String(row.item_name || "").toLowerCase() === itemFilter.toLowerCase();
      const matchSearch =
        !q ||
        String(row.item_code || "").toLowerCase().includes(q) ||
        String(row.item_name || "").toLowerCase().includes(q) ||
        String(row.category_name || "").toLowerCase().includes(q) ||
        String(row.vendor_donor_name || "").toLowerCase().includes(q) ||
        String(row.invoice_no || "").toLowerCase().includes(q) ||
        String(row.source || "").toLowerCase().includes(q) ||
        String(row.remarks || "").toLowerCase().includes(q);
      return matchCategory && matchItem && matchSearch;
    });
  }, [assetInRecords, search, categoryFilter, itemFilter, categoryMap]);

  // 3. Filtered Asset Out
  const filteredAssetOut = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assetOutRecords.filter((row) => {
      const matchItem =
        itemFilter === "All" ||
        String(row.item_id || "") === itemFilter ||
        String(row.item_name || "").toLowerCase() === itemFilter.toLowerCase();
      const matchSearch =
        !q ||
        String(row.item_code || "").toLowerCase().includes(q) ||
        String(row.item_name || "").toLowerCase().includes(q) ||
        String(row.issued_to || "").toLowerCase().includes(q) ||
        String(row.purpose || "").toLowerCase().includes(q) ||
        String(row.project_name || "").toLowerCase().includes(q) ||
        String(row.remarks || "").toLowerCase().includes(q) ||
        String(row.source || "").toLowerCase().includes(q);
      return matchItem && matchSearch;
    });
  }, [assetOutRecords, search, itemFilter]);

  // 4. Filtered Ledger
  const filteredLedger = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assetLedger.filter((row) => {
      const matchTxnType =
        ledgerTxnTypeFilter === "All" ||
        String(row.txn_type || "").toUpperCase() ===
          ledgerTxnTypeFilter.toUpperCase();
      const matchItem =
        itemFilter === "All" ||
        String(row.item_id || "") === itemFilter ||
        String(row.item_name || "").toLowerCase() === itemFilter.toLowerCase();
      const matchSearch =
        !q ||
        String(row.item_code || "").toLowerCase().includes(q) ||
        String(row.item_name || "").toLowerCase().includes(q) ||
        String(row.remarks || "").toLowerCase().includes(q);
      return matchTxnType && matchItem && matchSearch;
    });
  }, [assetLedger, search, itemFilter, ledgerTxnTypeFilter]);

  // Dynamic Totals
  const itemsTotalStockQty = useMemo(() => {
    if (categoryFilter === "All" && !search.trim()) {
      return (
        assetStats?.totalQty ??
        assetItemSummary?.total_current_qty ??
        filteredItems.reduce((acc, it) => acc + Math.max(0, it.current_qty), 0)
      );
    }
    return filteredItems.reduce(
      (acc, it) => acc + Math.max(0, it.current_qty),
      0,
    );
  }, [filteredItems, assetStats, assetItemSummary, categoryFilter, search]);

  const assetInTotalQty = useMemo(
    () => filteredAssetIn.reduce((acc, it) => acc + Number(it.qty || 0), 0),
    [filteredAssetIn],
  );

  const assetOutTotalQty = useMemo(
    () => filteredAssetOut.reduce((acc, it) => acc + Number(it.qty || 0), 0),
    [filteredAssetOut],
  );

  const ledgerSummary = useMemo(() => {
    let totalIn = 0;
    let totalOut = 0;
    filteredLedger.forEach((row) => {
      const q = Number(row.qty || 0);
      if (String(row.txn_type).toUpperCase() === "IN") totalIn += q;
      else if (String(row.txn_type).toUpperCase() === "OUT") totalOut += q;
    });
    return {
      totalIn,
      totalOut,
      netMoved: totalIn - totalOut,
      count: filteredLedger.length,
    };
  }, [filteredLedger]);

  // Paginated Rows
  const assetInPagination = paginate(filteredAssetIn, assetInPage);
  const assetOutPagination = paginate(filteredAssetOut, assetOutPage);
  const ledgerPagination = paginate(filteredLedger, ledgerPage);

  const handleResetFilters = () => {
    setSearch("");
    setCategoryFilter("All");
    setItemFilter("All");
    setLedgerTxnTypeFilter("All");
    setItemsPage(1);
    setAssetInPage(1);
    setAssetOutPage(1);
    setLedgerPage(1);
  };

  const handleDeleteItem = async (item: AssetItem) => {
    const result = await showConfirmDialog(
      "Are you sure?",
      `Mark "${item.name}" as inactive?`,
    );
    if (!result.isConfirmed || !item.id) return;
    const success = await deleteAssetItem(item.id);
    if (success) {
      handleSuccessResponse("Asset Item", "marked inactive", null);
      await fetchAssetItemSummary();
      try {
        const res = await API.get("/asset/items");
        setAllItems(res.data?.data || []);
      } catch {}
    }
  };

  return (
    <div>
      <PageBreadcrumb
        title="Asset Management"
        name="Asset Management"
        breadCrumbItems={["Apps", "Asset Management"]}
      />

      <div className="mt-6">
        {/* Top Stat Cards */}
        <div className="grid lg:grid-cols-4 md:grid-cols-2 grid-cols-1 gap-6 mb-6">
          <StatCard
            label="Total Items"
            value={
              assetStats?.totalItems ??
              assetItemSummary?.total_items ??
              (allItems.length || assetItems.length)
            }
            icon="mgc_box_3_line"
            bg="bg-primary/20 text-primary"
            iconColor="text-primary"
          />
          <StatCard
            label="Asset Quantity"
            value={fmtNumber(
              assetStats?.totalQty ?? assetItemSummary?.total_current_qty ?? 0,
            )}
            icon="mgc_inventory_line"
            bg="bg-success/20 text-success"
            iconColor="text-success"
          />
          <StatCard
            label="Active Items"
            value={activeCount}
            icon="mgc_check_circle_line"
            bg="bg-success/20 text-success"
            iconColor="text-success"
          />
          <StatCard
            label="Inactive Items"
            value={inactiveCount}
            icon="mgc_close_circle_line"
            bg="bg-dark/10 text-dark"
            iconColor="text-dark"
          />
        </div>

        {/* Unified Filter Card */}
        <div className="card p-4 mb-4">
          <div className="flex flex-wrap items-center gap-3">
            {/* Search Input */}
            <div className="relative flex-1 min-w-[200px]">
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setItemsPage(1);
                  setAssetInPage(1);
                  setAssetOutPage(1);
                  setLedgerPage(1);
                }}
                className="form-input w-full pe-10 text-sm"
                placeholder="Search by code, item, location, remarks..."
              />
              <span className="absolute inset-y-0 end-3 flex items-center text-slate-400">
                <i className="mgc_search_line text-lg" />
              </span>
            </div>

            {/* Category Filter */}
            {(activeTab === "items" || activeTab === "in") && (
              <div className="w-full sm:w-56">
                <select
                  value={categoryFilter}
                  onChange={(e) => {
                    setCategoryFilter(e.target.value);
                    setItemsPage(1);
                    setAssetInPage(1);
                  }}
                  className="form-select text-sm w-full"
                >
                  {categoryOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Item Filter (on in, out, ledger tabs) */}
            {(activeTab === "in" ||
              activeTab === "out" ||
              activeTab === "ledger") && (
              <div className="w-full sm:w-56">
                <select
                  value={itemFilter}
                  onChange={(e) => {
                    setItemFilter(e.target.value);
                    setAssetInPage(1);
                    setAssetOutPage(1);
                    setLedgerPage(1);
                  }}
                  className="form-select text-sm w-full"
                >
                  <option value="All">All Items</option>
                  {itemOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Direction Filter (on Ledger tab) */}
            {activeTab === "ledger" && (
              <div className="w-full sm:w-44">
                <select
                  value={ledgerTxnTypeFilter}
                  onChange={(e) => {
                    setLedgerTxnTypeFilter(
                      e.target.value as "All" | "IN" | "OUT",
                    );
                    setLedgerPage(1);
                  }}
                  className="form-select text-sm w-full"
                >
                  <option value="All">All Directions</option>
                  <option value="IN">IN (Incoming)</option>
                  <option value="OUT">OUT (Outgoing)</option>
                </select>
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
                    Total Current Stock Quantity:{" "}
                    <strong className="text-emerald-600 dark:text-emerald-400 text-sm font-bold">
                      {fmtNumber(itemsTotalStockQty)}
                    </strong>{" "}
                    units
                  </span>
                  <span className="text-slate-300 dark:text-slate-700">|</span>
                  <span className="text-slate-500 dark:text-slate-400">
                    Total Unique Items:{" "}
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      {assetItemsTotal || filteredItems.length}
                    </span>
                  </span>
                  {categoryFilter !== "All" && (
                    <>
                      <span className="text-slate-300 dark:text-slate-700">
                        |
                      </span>
                      <span className="text-slate-500 dark:text-slate-400">
                        Category:{" "}
                        <span className="font-semibold text-primary">
                          {categoryMap[categoryFilter] || categoryFilter}
                        </span>
                      </span>
                    </>
                  )}
                </>
              )}

              {activeTab === "in" && (
                <>
                  <span className="text-slate-500 dark:text-slate-400">
                    Total Asset In Quantity:{" "}
                    <strong className="text-emerald-600 dark:text-emerald-400 text-sm font-bold">
                      +{fmtNumber(assetInTotalQty)}
                    </strong>{" "}
                    units
                  </span>
                  <span className="text-slate-300 dark:text-slate-700">|</span>
                  <span className="text-slate-500 dark:text-slate-400">
                    Total Receipts:{" "}
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      {filteredAssetIn.length}
                    </span>
                  </span>
                </>
              )}

              {activeTab === "out" && (
                <>
                  <span className="text-slate-500 dark:text-slate-400">
                    Total Asset Out Quantity:{" "}
                    <strong className="text-rose-600 dark:text-rose-400 text-sm font-bold">
                      -{fmtNumber(assetOutTotalQty)}
                    </strong>{" "}
                    units
                  </span>
                  <span className="text-slate-300 dark:text-slate-700">|</span>
                  <span className="text-slate-500 dark:text-slate-400">
                    Total Issues:{" "}
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      {filteredAssetOut.length}
                    </span>
                  </span>
                </>
              )}

              {activeTab === "ledger" && (
                <>
                  <span className="text-slate-500 dark:text-slate-400">
                    Total IN:{" "}
                    <strong className="text-emerald-600 dark:text-emerald-400 text-sm font-bold">
                      +{fmtNumber(ledgerSummary.totalIn)}
                    </strong>
                  </span>
                  <span className="text-slate-300 dark:text-slate-700">|</span>
                  <span className="text-slate-500 dark:text-slate-400">
                    Total OUT:{" "}
                    <strong className="text-rose-600 dark:text-rose-400 text-sm font-bold">
                      -{fmtNumber(ledgerSummary.totalOut)}
                    </strong>
                  </span>
                  <span className="text-slate-300 dark:text-slate-700">|</span>
                  <span className="text-slate-500 dark:text-slate-400">
                    Net Moved:{" "}
                    <strong className="text-primary text-sm font-bold">
                      {fmtNumber(ledgerSummary.netMoved)}
                    </strong>
                  </span>
                  <span className="text-slate-300 dark:text-slate-700">|</span>
                  <span className="text-slate-500 dark:text-slate-400">
                    Total Transactions:{" "}
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      {filteredLedger.length}
                    </span>
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Tab Buttons */}
        <div className="card mb-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2">
              {TAB_CONFIG.map(({ key, label, icon }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveTab(key)}
                  className={`btn text-sm font-medium flex items-center gap-2 ${
                    activeTab === key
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
              {activeTab === "out" && (
                <button
                  type="button"
                  onClick={() => setShowIssueForm((prev) => !prev)}
                  className="btn bg-warning/20 text-sm font-medium text-warning hover:text-white hover:bg-warning flex items-center gap-2"
                >
                  <i className="mgc_send_line text-base" />
                  {showIssueForm ? "Cancel" : "Issue Asset"}
                </button>
              )}
              {can_add && (
                <button
                  type="button"
                  onClick={() => navigate("/apps/asset-management/add")}
                  className="btn bg-blue-600 text-white"
                >
                  <i className="mgc_add_circle_line me-2"></i>
                  Add Asset
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Active Tab View */}
        {activeTab === "items" && (
          <>
            <ItemsTab
              items={filteredItems}
              onEdit={(item) =>
                navigate(`/apps/asset-management/edit/${item.id}`)
              }
              onDelete={handleDeleteItem}
              can_update={can_update}
              can_delete={can_delete}
            />
            <Pagination
              currentPage={itemsPage}
              totalPages={Math.ceil(assetItemsTotal / ITEMS_PER_PAGE)}
              startIndex={(itemsPage - 1) * ITEMS_PER_PAGE}
              totalItems={assetItemsTotal}
              itemsPerPage={ITEMS_PER_PAGE}
              onPageChange={setItemsPage}
            />
          </>
        )}

        {activeTab === "in" && (
          <>
            <AssetInTab records={assetInPagination.rows} />
            <Pagination
              currentPage={assetInPage}
              totalPages={assetInPagination.totalPages}
              startIndex={assetInPagination.startIndex}
              totalItems={filteredAssetIn.length}
              itemsPerPage={ITEMS_PER_PAGE}
              onPageChange={setAssetInPage}
            />
          </>
        )}

        {activeTab === "out" && (
          <AssetOutTab
            loading={loading}
            assetItems={allItems.length ? allItems : assetItems}
            assetOutRecords={filteredAssetOut}
            assetOutPage={assetOutPage}
            setAssetOutPage={setAssetOutPage}
            assetOutPagination={assetOutPagination}
            showForm={showIssueForm}
            setShowForm={setShowIssueForm}
          />
        )}

        {activeTab === "ledger" && (
          <LedgerTab
            loading={loading}
            assetItems={allItems.length ? allItems : assetItems}
            assetLedger={assetLedger}
            filteredLedger={filteredLedger}
            ledgerItemId={itemFilter}
            setLedgerItemId={setItemFilter}
            ledgerPage={ledgerPage}
            setLedgerPage={setLedgerPage}
            ledgerPagination={ledgerPagination}
          />
        )}
      </div>
    </div>
  );
};

export default AssetManagementApp;
