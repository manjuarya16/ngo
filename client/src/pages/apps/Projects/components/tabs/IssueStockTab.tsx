import { useState, useEffect, useMemo } from "react";
import { useStockStore } from "@/store/stockStore";
import { useAssetStore } from "@/store/assetStore";
import { useProjectManagementStore } from "@/store/projectManagementStore";
import {
  formatCurrency,
  numberValue,
  today,
} from "../shared/ProjectFormComponents";
import { handleSuccessResponse, showErrorAlert } from "@/utils/swalAlert";
import { API } from "@/config";
import type {
  IssuedItem,
  NewProjectIssueStockTabProps,
  IssueType,
  ProjectInventoryTransaction,
} from "@/interface/projectManagementInterface";

type IssueSource = "reserved" | "general";

const isReservedAssetItem = (item: { item_kind?: string }) =>
  String(item.item_kind || "").toLowerCase().includes("non");

const normalizeText = (value?: string | null) =>
  String(value || "")
    .trim()
    .toLowerCase();

const isGeneralConsumableStockItem = (stockItem: any, assetItems: any[] = []) => {
  if (!stockItem || stockItem.asset_item_id) return false;

  const itemName = normalizeText(stockItem.name);
  const itemCode = normalizeText(stockItem.code);
  const hasMatchingAsset = (assetItems || []).some((assetItem: any) => {
    const assetStatus = String(assetItem?.status || "").toUpperCase();
    const assetName = normalizeText(assetItem?.name);
    const assetCode = normalizeText(assetItem?.code);
    return (
      (assetStatus === "A" || assetStatus === "ACTIVE") &&
      (assetName === itemName ||
        assetCode === itemCode ||
        assetName === itemCode ||
        assetCode === itemName)
    );
  });

  return !hasMatchingAsset;
};

const reservedItemKey = (item: {
  donation_item_id?: number | string;
  item_name?: string;
  item_kind?: string;
  unit?: string;
}) =>
  item.donation_item_id
    ? `donation-${item.donation_item_id}`
    : `item-${String(item.item_name || "").toLowerCase()}-${String(
        item.item_kind || "",
      ).toLowerCase()}-${String(item.unit || "").toLowerCase()}`;

const ProjectIssueStockTab = ({
  projectId,
  projectUuid,
}: NewProjectIssueStockTabProps) => {
  const { items: stockItems, getItems, addStockOut } = useStockStore();
  const { assetItems, fetchAssetItems } = useAssetStore();
  const { getProjectStockOut, getProjectAssetOut, issueProjectAsset } =
    useProjectManagementStore();

  const [activeType, setActiveType] = useState<IssueType>("stock");
  const [issueSource, setIssueSource] = useState<IssueSource>("reserved");
  const [issuedItems, setIssuedItems] = useState<IssuedItem[]>([]);
  const [pendingItems, setPendingItems] = useState<IssuedItem[]>([]);
  const [reservedStockIn, setReservedStockIn] = useState<
    ProjectInventoryTransaction[]
  >([]);
  const [reservedStockOut, setReservedStockOut] = useState<
    ProjectInventoryTransaction[]
  >([]);
  const [isSaving, setIsSaving] = useState(false);
  const [issueDate, setIssueDate] = useState(today());
  const [issuedByName, setIssuedByName] = useState<string>("");
  const [purposeText, setPurposeText] = useState("");
  const [remarksText, setRemarksText] = useState("");

  const syncPendingField = (patch: Partial<IssuedItem>) =>
    setPendingItems((prev) => prev.map((item) => ({ ...item, ...patch })));
  const [searchQuery, setSearchQuery] = useState("");
  const [staffUsers, setStaffUsers] = useState<{ user_id: string; user_name: string }[]>([]);

  useEffect(() => {
    getItems();
    fetchAssetItems();
    // Fetch active non-volunteer staff for the Issued By dropdown
    API.get("/volunteer-attendance/salary/assignable-users")
      .then((res) => {
        const data = res.data?.data || res.data || [];
        setStaffUsers(Array.isArray(data) ? data : []);
      })
      .catch(() => setStaffUsers([]));
  }, []);

  useEffect(() => {
    if (!projectUuid && !projectId) return;
    refreshIssued();
  }, [projectUuid, projectId]);

  const refreshIssued = async () => {
    const projectIdString = String(projectUuid || projectId);
    if (!projectIdString) return;
    try {
      const reservedInventoryRequest = projectUuid
        ? API.get("/project-management/project-inventory", {
            params: { projectId: String(projectUuid) },
          })
        : Promise.resolve({ data: { data: { stockIn: [], stockOut: [] } } });

      const [stockRows, assetRows, reservedInventoryResponse] =
        await Promise.all([
        getProjectStockOut(projectIdString),
        getProjectAssetOut(projectIdString),
          reservedInventoryRequest,
        ]);

      const reservedInventory =
        reservedInventoryResponse.data?.data || { stockIn: [], stockOut: [] };
      const reservedInRows = Array.isArray(reservedInventory.stockIn)
        ? reservedInventory.stockIn
        : [];
      const reservedOutRows = Array.isArray(reservedInventory.stockOut)
        ? reservedInventory.stockOut
        : [];

      setReservedStockIn(reservedInRows);
      setReservedStockOut(reservedOutRows);

      const mapped = [
        ...reservedOutRows.map((r: ProjectInventoryTransaction) => ({
          id: `reserved-${r.id}`,
          type: isReservedAssetItem(r) ? ("asset" as IssueType) : ("stock" as IssueType),
          source: "reserved" as IssueSource,
          inventory_transaction_id: r.id,
          donation_item_id: r.donation_item_id,
          item_kind: r.item_kind,
          item_id: r.id,
          item_name: r.item_name || String(r.id),
          qty: numberValue(r.quantity),
          unit: r.unit,
          unit_cost: numberValue(r.unit_cost),
          issue_date: r.txn_date || today(),
          issued_by: r.donor_name,
          purpose: "Project Reserved",
          remarks: r.remarks,
        })),
        ...stockRows.map((r: any) => ({
          id: r.id,
          type: "stock" as IssueType,
          source: "general" as IssueSource,
          item_id: r.item_id,
          item_name: r.item_name || String(r.item_id),
          qty: numberValue(r.qty),
          unit: r.unit,
          unit_cost: numberValue(r.unit_cost),
          issue_date: r.issue_date || today(),
          issued_by: r.issued_by,
          purpose: r.purpose,
          remarks: r.remarks,
        })),
        ...assetRows.map((r: any) => ({
          id: r.id,
          type: "asset" as IssueType,
          source: "general" as IssueSource,
          item_id: r.item_id,
          item_name: r.item_name || String(r.item_id),
          qty: numberValue(r.qty),
          unit: r.unit,
          unit_cost: numberValue(r.unit_cost),
          issue_date: r.issue_date || today(),
          issued_by: r.issued_by ?? r.issued_to,
          purpose: r.purpose,
          remarks: r.remarks,
        })),
      ].sort(
        (a, b) =>
          new Date(b.issue_date).getTime() - new Date(a.issue_date).getTime(),
      );
      setIssuedItems(mapped);
    } catch (fetchError: any) {
      const msg =
        fetchError?.response?.data?.message ||
        fetchError?.message ||
        "Failed to load issued items.";
      showErrorAlert("Fetch Error", msg);
    }
  };

  const activeStockItems = (stockItems || []).filter(
    (stockItem: any) =>
      (stockItem.status === "A" || stockItem.status === "Active") &&
      isGeneralConsumableStockItem(stockItem, assetItems),
  );
  const activeAssetItems = (assetItems || []).filter(
    (assetItem: any) =>
      (assetItem.status === "A" || assetItem.status === "Active") &&
      assetItem.condition === "Good",
  );

  const reservedIssuedQtyByKey = useMemo(() => {
    const totals = new Map<string, number>();
    reservedStockOut.forEach((row) => {
      const key = reservedItemKey(row);
      totals.set(key, (totals.get(key) || 0) + numberValue(row.quantity));
    });
    return totals;
  }, [reservedStockOut]);

  const reservedItems = useMemo(
    () =>
      reservedStockIn
        .map((row) => {
          const issuedQty = reservedIssuedQtyByKey.get(reservedItemKey(row)) || 0;
          const availableQty = Math.max(0, numberValue(row.quantity) - issuedQty);
          const issueType = isReservedAssetItem(row)
            ? ("asset" as IssueType)
            : ("stock" as IssueType);

          return {
            ...row,
            id: row.id,
            source: "reserved" as IssueSource,
            issue_type: issueType,
            inventory_transaction_id: row.id,
            name: row.item_name || String(row.id),
            category: row.donor_name
              ? `Project Reserved - ${row.donor_name}`
              : "Project Reserved",
            current_stock: availableQty,
            current_qty: availableQty,
            available_qty: availableQty,
            unit: row.unit || "Pcs",
            unit_cost: numberValue(row.unit_cost),
          };
        })
        .filter((item) => item.available_qty > 0),
    [reservedIssuedQtyByKey, reservedStockIn],
  );

  const reservedStockItems = reservedItems.filter(
    (item) => item.issue_type === "stock",
  );
  const reservedAssetItems = reservedItems.filter(
    (item) => item.issue_type === "asset",
  );

  const activeSourceItems =
    issueSource === "reserved"
      ? activeType === "stock"
        ? reservedStockItems
        : reservedAssetItems
      : activeType === "stock"
        ? activeStockItems
        : activeAssetItems;

  const displayItems = activeSourceItems.filter(
    (item: any) =>
      !searchQuery ||
      (item.name || "").toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const stockItemCount =
    issueSource === "reserved" ? reservedStockItems.length : activeStockItems.length;
  const assetItemCount =
    issueSource === "reserved" ? reservedAssetItems.length : activeAssetItems.length;

  const addToPending = (item: any) => {
    const source: IssueSource = item.source === "reserved" ? "reserved" : "general";
    const itemType: IssueType = item.issue_type || activeType;
    const sourceItemId =
      source === "reserved" ? item.inventory_transaction_id || item.id : item.id;
    const alreadyPending = pendingItems.find(
      (pendingItem) =>
        pendingItem.item_id === sourceItemId &&
        pendingItem.type === itemType &&
        (pendingItem.source || "general") === source,
    );
    if (alreadyPending) return;
    setPendingItems((prev) => [
      ...prev,
      {
        type: itemType,
        source,
        inventory_transaction_id:
          source === "reserved" ? item.inventory_transaction_id || item.id : undefined,
        donation_item_id: item.donation_item_id,
        item_kind: item.item_kind,
        item_id: sourceItemId,
        item_name: item.name || item.item_name,
        qty: 1,
        unit: item.unit || "Pcs",
        unit_cost: source === "reserved" ? numberValue(item.unit_cost) : 0,
        issue_date: issueDate,
        issued_by: issuedByName,
        purpose: purposeText,
        remarks: remarksText,
        available_qty:
          item.available_qty ??
          (itemType === "stock"
            ? numberValue(item.current_stock)
            : numberValue(item.current_qty)),
      },
    ]);
  };

  const updatePending = (index: number, patch: Partial<IssuedItem>) =>
    setPendingItems((prev) =>
      prev.map((pendingItem, pendingIndex) =>
        pendingIndex === index ? { ...pendingItem, ...patch } : pendingItem,
      ),
    );

  const removePending = (index: number) =>
    setPendingItems((prev) =>
      prev.filter((_pendingItem, pendingIndex) => pendingIndex !== index),
    );

  const handleIssueAll = async () => {
    if (!pendingItems.length) {
      showErrorAlert("No Items", "Select items to issue first.");
      return;
    }

    const resolvedUuid = projectUuid || null;
    if (!resolvedUuid) {
      showErrorAlert(
        "Error",
        "Save the project details first before issuing stock.",
      );
      return;
    }

    setIsSaving(true);
    try {
      for (const pendingItem of pendingItems) {
        const issueQty = Math.max(1, Number(pendingItem.qty) || 1);
        if (pendingItem.source === "reserved") {
          const response = await API.post(
            "/project-management/issue-project-inventory",
            {
              project_id: resolvedUuid,
              inventory_transaction_id:
                pendingItem.inventory_transaction_id || pendingItem.item_id,
              qty: issueQty,
              issue_date: pendingItem.issue_date || issueDate,
              issued_by: pendingItem.issued_by || issuedByName,
              purpose: pendingItem.purpose || purposeText,
              remarks: pendingItem.remarks || remarksText,
            },
          );
          if (!response.data?.success) {
            throw new Error(
              response.data?.message ||
                `Failed to issue reserved item: ${pendingItem.item_name}`,
            );
          }
        } else if (pendingItem.type === "asset") {
          const result = await issueProjectAsset({
            item_id: pendingItem.item_id,
            qty: issueQty,
            project_id: resolvedUuid,
            issue_date: pendingItem.issue_date || issueDate,
            issued_to: pendingItem.issued_by || issuedByName,
            remarks: pendingItem.remarks || remarksText,
            unit_cost: numberValue(pendingItem.unit_cost),
          });
          if (!result)
            throw new Error(`Failed to issue asset: ${pendingItem.item_name}`);
        } else {
          const issuedId = await addStockOut({
            item_id: pendingItem.item_id,
            qty: issueQty,
            purpose: "Other",
            issue_date: pendingItem.issue_date || issueDate,
            issued_by: pendingItem.issued_by || issuedByName,
            remarks: pendingItem.remarks || remarksText,
            project_id: resolvedUuid,
            unit_cost: numberValue(pendingItem.unit_cost),
          });
          if (!issuedId)
            throw new Error(`Failed to issue stock: ${pendingItem.item_name}`);
        }
      }

      await handleSuccessResponse("Stock/Assets", "issued", null);
      setPendingItems([]);
      await getItems();
      await fetchAssetItems();
      await refreshIssued();
    } catch (issueError: any) {
      const msg =
        issueError?.response?.data?.message ||
        issueError?.response?.data?.error ||
        issueError?.message ||
        "Failed to issue items.";
      showErrorAlert("Issue Failed", msg);
    } finally {
      setIsSaving(false);
    }
  };

  const totalValue = issuedItems.reduce(
    (sum, issuedItem) =>
      sum + (Number(issuedItem.qty) || 0) * (Number(issuedItem.unit_cost) || 0),
    0,
  );
  const pendingValue = pendingItems.reduce(
    (sum, pendingItem) =>
      sum + (Number(pendingItem.qty) || 0) * (Number(pendingItem.unit_cost) || 0),
    0,
  );

  return (
    <div className="space-y-6">
      {/* {!projectUuid && !projectId && (
        <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-300 dark:border-yellow-700 rounded p-4 text-sm text-yellow-800 dark:text-yellow-300">
          <i className="mgc_warning_line me-2" />
          <strong>Project not saved yet.</strong> Please save Project Details (Tab 1) before issuing stock or assets.
        </div>
      )}

      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded p-4 text-sm text-blue-800 dark:text-blue-300">
        <i className="mgc_information_line me-2" />
        Issuing <strong>consumable stock</strong> deducts from Stock inventory.
        Issuing <strong>non-consumable (asset) items</strong> deducts from Asset inventory.
      </div> */}

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 border rounded-lg p-4 dark:border-gray-700 bg-slate-50 dark:bg-slate-800/40">
        <div>
          <label className="block text-xs font-medium mb-1">Issue Date</label>
          <input
            type="date"
            className="form-input w-full"
            value={issueDate}
            onChange={(e) => { setIssueDate(e.target.value); syncPendingField({ issue_date: e.target.value }); }}
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Issued By</label>
          <select
            className="form-select w-full"
            value={issuedByName}
            onChange={(e) => { setIssuedByName(e.target.value); syncPendingField({ issued_by: e.target.value }); }}
          >
            <option value="">— Select Staff —</option>
            {staffUsers.map((u) => (
              <option key={u.user_id} value={u.user_name}>
                {u.user_name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Purpose</label>
          <input
            className="form-input w-full"
            placeholder="Purpose of issue"
            value={purposeText}
            onChange={(e) => { setPurposeText(e.target.value); syncPendingField({ purpose: e.target.value }); }}
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Remarks</label>
          <input
            className="form-input w-full"
            placeholder="Optional"
            value={remarksText}
            onChange={(e) => { setRemarksText(e.target.value); syncPendingField({ remarks: e.target.value }); }}
          />
        </div>
      </div>

      <div className="border rounded-lg dark:border-gray-700 overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 px-4 py-3 bg-white dark:bg-slate-900 border-b dark:border-gray-700">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500 me-1">
            Issue Source
          </span>
          {(
            [
              ["reserved", `Project Reserved (${reservedItems.length})`],
              ["general", "General NGO Stock"],
            ] as const
          ).map(([source, label]) => (
            <button
              key={source}
              type="button"
              onClick={() => {
                setIssueSource(source);
                setSearchQuery("");
              }}
              className={`px-3 py-1.5 rounded text-xs font-semibold transition ${
                issueSource === source
                  ? "bg-emerald-600 text-white"
                  : "bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 px-4 py-3 bg-slate-50 dark:bg-slate-800 border-b dark:border-gray-700">
          <button
            type="button"
            onClick={() => {
              setActiveType("stock");
              setSearchQuery("");
            }}
            className={`px-4 py-1.5 rounded text-sm font-medium transition ${activeType === "stock" ? "bg-primary text-white" : "bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 border dark:border-gray-600"}`}
          >
            Consumable Stock ({stockItemCount})
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveType("asset");
              setSearchQuery("");
            }}
            className={`px-4 py-1.5 rounded text-sm font-medium transition ${activeType === "asset" ? "bg-primary text-white" : "bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 border dark:border-gray-600"}`}
          >
            Non-Consumable Stock ({assetItemCount})
          </button>
          <input
            className="form-input ms-auto w-48 text-sm"
            placeholder="Search items..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="max-h-52 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-700">
          {displayItems.length === 0 ? (
            <div className="py-6 text-center text-slate-400 text-sm">
              No {activeType === "stock" ? "stock" : "asset"} items found
            </div>
          ) : (
            displayItems.map((displayItem: any) => {
              const displayItemSource: IssueSource =
                displayItem.source === "reserved" ? "reserved" : "general";
              const displayItemType: IssueType =
                displayItem.issue_type || activeType;
              const displayItemId =
                displayItemSource === "reserved"
                  ? displayItem.inventory_transaction_id || displayItem.id
                  : displayItem.id;
              const availableQty =
                displayItem.available_qty ??
                (displayItemType === "stock"
                  ? numberValue(displayItem.current_stock)
                  : numberValue(displayItem.current_qty));
              const alreadyAdded = pendingItems.some(
                (pendingItem) =>
                  pendingItem.item_id === displayItemId &&
                  pendingItem.type === displayItemType &&
                  (pendingItem.source || "general") === displayItemSource,
              );
              return (
                <div
                  key={`${displayItemSource}-${displayItem.id}`}
                  className="flex items-center justify-between px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                >
                  <div>
                    <p className="text-sm font-medium">{displayItem.name}</p>
                    <p className="text-xs text-slate-500">
                      {displayItem.category || displayItem.category_name || "—"}{" "}
                      · Available: {availableQty} {displayItem.unit || ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={alreadyAdded || availableQty <= 0}
                    onClick={() => addToPending(displayItem)}
                    className="btn bg-primary/20 text-xs text-primary hover:bg-primary hover:text-white disabled:opacity-40 disabled:cursor-not-allowed px-3 py-1"
                  >
                    {alreadyAdded
                      ? "Added"
                      : availableQty <= 0
                        ? "Out of Stock"
                        : "+ Add"}
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <h4 className="font-semibold text-sm">
            Items to Issue
            {pendingItems.length > 0 && (
              <span className="ms-2 text-xs text-slate-500">
                {pendingItems.length} item(s)
              </span>
            )}
          </h4>
        </div>

        {pendingItems.length === 0 ? (
          <div className="border border-dashed rounded p-6 text-center text-slate-500 text-sm">
            <i className="mgc_box_3_line text-3xl block mb-2" />
            Select items from the list above to add them here
          </div>
        ) : (
          <div className="overflow-x-auto border rounded-lg dark:border-gray-700">
            <table className="w-full text-sm divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-slate-50 dark:bg-slate-800">
                <tr>
                  {[
                    "#",
                    "Item",
                    "Source",
                    "Type",
                    "Available",
                    "Qty",
                    "Issue Date",
                    "Issued By",
                    "Purpose",
                    "Remarks",
                    "",
                  ].map((header) => (
                    <th
                      key={header}
                      className="px-3 py-2 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 whitespace-nowrap"
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {pendingItems.map((pendingItem, index) => (
                  <tr
                    key={index}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  >
                    <td className="px-3 py-2 text-slate-400 text-xs">
                      {index + 1}
                    </td>
                    <td className="px-3 py-2 font-medium whitespace-nowrap">
                      {pendingItem.item_name}
                    </td>
                    <td className="px-3 py-2">
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                          pendingItem.source === "reserved"
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {pendingItem.source === "reserved"
                          ? "Project Reserved"
                          : "General NGO"}
                      </span>
                    </td>
                    <td className="px-3 py-2">
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full font-medium ${pendingItem.type === "stock" ? "bg-blue-100 text-blue-700" : "bg-purple-100 text-purple-700"}`}
                      >
                        {pendingItem.type === "stock"
                          ? "Consumable"
                          : "Non-Consumable"}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-xs text-slate-500">
                      {pendingItem.available_qty ?? "—"} {pendingItem.unit}
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        className="form-input w-20 text-sm"
                        style={{ MozAppearance: "textfield" } as any}
                        value={
                          pendingItem.qty === 0 || pendingItem.qty === ""
                            ? ""
                            : pendingItem.qty
                        }
                        onChange={(e) => {
                          const cleaned = e.target.value.replace(/[^0-9]/g, "");
                          updatePending(index, {
                            qty: cleaned === "" ? "" : Number(cleaned),
                          });
                        }}
                        onBlur={() => {
                          const currentVal = Number(pendingItem.qty);
                          if (!currentVal || currentVal <= 0) {
                            updatePending(index, { qty: 1 });
                          }
                        }}
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="date"
                        className="form-input w-36 text-sm"
                        value={pendingItem.issue_date}
                        onChange={(e) =>
                          updatePending(index, { issue_date: e.target.value })
                        }
                      />
                    </td>
                    <td className="px-3 py-2">
                      <select
                        className="form-select w-32 text-sm"
                        value={pendingItem.issued_by || ""}
                        onChange={(e) => updatePending(index, { issued_by: e.target.value })}
                      >
                        <option value="">— Select —</option>
                        {staffUsers.map((u) => (
                          <option key={u.user_id} value={u.user_name}>{u.user_name}</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-2">
                      <input
                        className="form-input w-28 text-sm"
                        placeholder="Purpose"
                        value={pendingItem.purpose || ""}
                        onChange={(e) => updatePending(index, { purpose: e.target.value })}
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        className="form-input w-28 text-sm"
                        placeholder="Remarks"
                        value={pendingItem.remarks || ""}
                        onChange={(e) => updatePending(index, { remarks: e.target.value })}
                      />
                    </td>
                    <td className="px-3 py-2">
                      <button
                        type="button"
                        onClick={() => removePending(index)}
                        className="text-danger"
                      >
                        <i className="mgc_delete_line text-lg" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {pendingItems.length > 0 && (
          <div className="flex justify-end mt-3">
            <button
              type="button"
              onClick={handleIssueAll}
              disabled={isSaving}
              className="btn bg-warning/20 text-sm font-medium text-warning hover:text-white hover:bg-warning disabled:opacity-50"
            >
              <i className="mgc_send_line me-2" />
              {isSaving
                ? "Issuing..."
                : `Issue ${pendingItems.length} Item(s) to Project`}
            </button>
          </div>
        )}
      </div>

      <div className="border dark:border-gray-700 rounded-lg">
        <div className="px-5 py-4 border-b dark:border-gray-700">
          <p className="font-medium text-sm">Stock Issued to This Project</p>
          <p className="text-xs text-slate-500 mt-0.5">
            {issuedItems.length} record(s) · Total:{" "}
            <span className="font-medium">{formatCurrency(totalValue)}</span>
          </p>
        </div>
        {issuedItems.length === 0 ? (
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
                    "Source",
                    "Type",
                    "Qty",
                    "Unit Cost",
                    "Total",
                    "Date",
                    "Issued By",
                    "Purpose",
                    "Remarks",
                  ].map((header) => (
                    <th
                      key={header}
                      className="px-3 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 whitespace-nowrap"
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {issuedItems.map((issuedItem, index) => (
                  <tr
                    key={`issued-${issuedItem.source ?? "general"}-${issuedItem.type ?? "stock"}-${String(issuedItem.id ?? "")}-${index}`}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  >
                    <td className="px-3 py-3 text-slate-400 text-xs">
                      {index + 1}
                    </td>
                    <td className="px-3 py-3 font-medium">
                      {issuedItem.item_name}
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                          issuedItem.source === "reserved"
                            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300"
                            : "bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200"
                        }`}
                      >
                        {issuedItem.source === "reserved"
                          ? "Project Reserved"
                          : "General NGO"}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full font-medium ${issuedItem.type === "stock" ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300" : "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300"}`}
                      >
                        {issuedItem.type === "stock"
                          ? "Consumable"
                          : "Non-Consumable"}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      {issuedItem.qty} {issuedItem.unit || ""}
                    </td>
                    <td className="px-3 py-3">
                      ₹
                      {numberValue(issuedItem.unit_cost).toLocaleString(
                        "en-IN",
                      )}
                    </td>
                    <td className="px-3 py-3 font-medium">
                      {formatCurrency(
                        (Number(issuedItem.qty) || 0) *
                          (Number(issuedItem.unit_cost) || 0),
                      )}
                    </td>
                    <td className="px-3 py-3">
                      {issuedItem.issue_date
                        ? new Date(issuedItem.issue_date).toLocaleDateString(
                            "en-IN",
                          )
                        : "—"}
                    </td>
                    <td className="px-3 py-3">{issuedItem.issued_by || "—"}</td>
                    <td className="px-3 py-3 text-xs text-slate-500">
                      {issuedItem.purpose || "—"}
                    </td>
                    <td className="px-3 py-3 text-xs text-slate-500">
                      {issuedItem.remarks || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-slate-50 dark:bg-slate-800 border-t dark:border-gray-700">
                <tr>
                  <td colSpan={6} className="px-3 py-3 text-xs font-semibold">
                    Total
                  </td>
                  <td className="px-3 py-3 text-sm font-bold">
                    {formatCurrency(totalValue)}
                  </td>
                  <td colSpan={4} />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProjectIssueStockTab;
