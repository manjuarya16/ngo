import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageBreadcrumb } from "@/components";
import { useAssetStore } from "@/store/assetStore";
import { handleSuccessResponse, showConfirmDialog } from "@/utils/swalAlert";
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

const paginate = <T extends { id?: number | string; created_at?: string }>(rows: T[], page: number) => {
  const sorted = [...rows].sort((a, b) => Number(b.id ?? 0) - Number(a.id ?? 0));
  const totalPages = Math.ceil(sorted.length / ITEMS_PER_PAGE);
  const startIndex = (page - 1) * ITEMS_PER_PAGE;
  return {
    totalPages,
    startIndex,
    rows: sorted.slice(startIndex, startIndex + ITEMS_PER_PAGE),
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
    assetInTotal,
    assetOutRecords,
    assetLedger,
    assetItemSummary,
    assetStats,
    categories,
    loading,
    fetchAssetItemsPaginated,
    fetchAssetInPaginated,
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
  const [ledgerItemId, setLedgerItemId] = useState("All");
  const [itemsPage, setItemsPage] = useState(1);
  const [assetInPage, setAssetInPage] = useState(1);
  const [assetOutPage, setAssetOutPage] = useState(1);
  const [ledgerPage, setLedgerPage] = useState(1);
  const [showIssueForm, setShowIssueForm] = useState(false);

  useEffect(() => {
    void (async () => {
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

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchAssetInPaginated(assetInPage, ITEMS_PER_PAGE, search);
    }, 300);
    return () => clearTimeout(timer);
  }, [assetInPage, search]);

  useEffect(() => {
    setAssetOutPage(1);
  }, [search]);
  useEffect(() => {
    setLedgerPage(1);
  }, [ledgerItemId, search]);

  /* stats - from backend global counts, don't change on pagination */
  const activeCount = assetStats?.activeItems ?? assetItems.filter((i) => i.status !== "Inactive" && i.status !== "I").length;
  const inactiveCount = assetStats?.inactiveItems ?? assetItems.filter((i) => i.status === "Inactive" || i.status === "I").length;

  const filteredItems = assetItems;

  const filteredLedger = useMemo(() => {
    const q = search.toLowerCase();
    return assetLedger.filter((e) => {
      const matchItem =
        ledgerItemId === "All" || String(e.item_id) === ledgerItemId;
      const matchSearch =
        !q ||
        String(e.item_code || "")
          .toLowerCase()
          .includes(q) ||
        String(e.item_name || "")
          .toLowerCase()
          .includes(q);
      return matchItem && matchSearch;
    });
  }, [assetLedger, ledgerItemId, search]);

  const filteredAssetIn = assetInRecords;

  const categoryOptions = useMemo(
    () => buildCategoryOptions(categories),
    [categories],
  );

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
        <div className="grid lg:grid-cols-4 md:grid-cols-2 grid-cols-1 gap-6 mb-6">
          <StatCard
            label="Total Items"
            value={assetStats?.totalItems ?? assetItemSummary?.total_items ?? assetItems.length}
            icon="mgc_box_3_line"
            bg="bg-primary/20 text-primary"
            iconColor="text-primary"
          />
          <StatCard
            label="Asset Quantity"
            value={fmtNumber(assetStats?.totalQty ?? assetItemSummary?.total_current_qty ?? 0)}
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

        <div className="card p-5 mb-4">
          <div className="grid lg:grid-cols-4 md:grid-cols-2 grid-cols-1 gap-3">
            <div className="relative lg:col-span-2">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="form-input w-full pe-10 text-sm"
                placeholder="Search by code, item, location..."
              />
              <span className="absolute inset-y-0 end-3 flex items-center text-slate-400">
                <i className="mgc_search_line text-lg" />
              </span>
            </div>
            {activeTab === "items" && (
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="form-select w-full text-sm"
              >
                {categoryOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            )}
            {activeTab === "ledger" && (
              <select
                value={ledgerItemId}
                onChange={(e) => setLedgerItemId(e.target.value)}
                className="form-select w-full text-sm"
              >
                <option value="All">All Items</option>
                {assetItems.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.code} — {item.name}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setCategoryFilter("All");
                setLedgerItemId("All");
              }}
              className="btn bg-dark/20 text-sm font-medium text-slate-800 dark:text-slate-200 hover:text-white hover:bg-dark"
            >
              Reset
            </button>
          </div>
        </div>

        <div className="card mb-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2">
              {TAB_CONFIG.map(({ key, label, icon }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveTab(key)}
                  className={`btn text-sm font-medium flex items-center gap-2 ${activeTab === key ? "bg-primary text-white" : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300"}`}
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
            <AssetInTab records={filteredAssetIn} />
            <Pagination
              currentPage={assetInPage}
              totalPages={Math.ceil(assetInTotal / ITEMS_PER_PAGE)}
              startIndex={(assetInPage - 1) * ITEMS_PER_PAGE}
              totalItems={assetInTotal}
              itemsPerPage={ITEMS_PER_PAGE}
              onPageChange={setAssetInPage}
            />
          </>
        )}

        {activeTab === "out" && (
          <AssetOutTab
            loading={loading}
            assetItems={assetItems}
            assetOutRecords={assetOutRecords}
            assetOutPage={assetOutPage}
            setAssetOutPage={setAssetOutPage}
            assetOutPagination={paginate(assetOutRecords, assetOutPage)}
            showForm={showIssueForm}
            setShowForm={setShowIssueForm}
          />
        )}

        {activeTab === "ledger" && (
          <LedgerTab
            loading={loading}
            assetItems={assetItems}
            assetLedger={assetLedger}
            filteredLedger={filteredLedger}
            ledgerItemId={ledgerItemId}
            setLedgerItemId={setLedgerItemId}
            ledgerPage={ledgerPage}
            setLedgerPage={setLedgerPage}
            ledgerPagination={paginate(filteredLedger, ledgerPage)}
          />
        )}
      </div>
    </div>
  );
};

export default AssetManagementApp;
