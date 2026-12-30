import React, { useState, useEffect } from "react";
import { IN_KIND_UNITS } from "../constants";
import { InKindItemModalProps } from "../../../../../../interface/donationInterface";

const InKindItemModal: React.FC<InKindItemModalProps> = ({
  showItemsModal,
  setShowItemsModal,
  selectedItemsMap,
  setSelectedItemsMap,
  itemsFilter,
  setItemsFilter,
  consumableItems,
  nonConsumableItems,
  addRow,
  addedItems,
  setFormData,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<"consumable" | "non-consumable">("consumable");

  // Pre-populate selections from the parent form list on modal open
  useEffect(() => {
    if (showItemsModal) {
      const initialMap: Record<string, any> = {};
      (addedItems || []).forEach((item: any) => {
        const key = item.source === "stock"
          ? `stock-${item.id || item.stock_master_item_id}`
          : `asset-${item.id || item.asset_item_id}`;
        initialMap[key] = {
          selected: true,
          quantity: item.quantity || 1,
          unit: item.unit || "Pcs",
          remarks: item.remarks || "",
          estimated_value: item.estimated_value || "",
        };
      });
      setSelectedItemsMap(initialMap);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showItemsModal]);

  if (!showItemsModal) return null;

  const currentItems = activeSubTab === "consumable" ? consumableItems : nonConsumableItems;

  const filteredItems = currentItems.filter((item: any) =>
    `${item.display_name || ""} ${item.path || ""}`
      .toLowerCase()
      .includes(itemsFilter.toLowerCase()),
  );

  const selectedCount = Object.values(selectedItemsMap).filter(
    (item: any) => item.selected,
  ).length;

  const handleClose = () => {
    setShowItemsModal(false);
    setSelectedItemsMap({});
    setItemsFilter("");
    setActiveSubTab("consumable");
  };

  const handleTabSwitch = (tab: "consumable" | "non-consumable") => {
    setActiveSubTab(tab);
    setItemsFilter("");
  };

  const handleAddSelected = () => {
    const newItems: any[] = [];

    Object.entries(selectedItemsMap)
      .filter(([, value]: any) => value.selected)
      .forEach(([key, value]: any) => {
        const dashIdx = key.indexOf("-");
        if (dashIdx === -1) return;
        const source = key.substring(0, dashIdx);
        const itemId = key.substring(dashIdx + 1);

        const itemsList = source === "stock" ? consumableItems : nonConsumableItems;
        const item = itemsList.find(
          (i: any) => String(i.id) === String(itemId),
        );
        if (!item) return;
        const estVal = value.estimated_value;
        newItems.push({
          donation_category: item.donation_category,
          item_name: item.item_name || item.display_name,
          quantity: value.quantity || 1,
          unit: value.unit || "Pcs",
          estimated_value: estVal === "" || estVal === undefined || estVal === null ? null : Number(estVal),
          remarks: value.remarks || "",
          stock_master_item_id: item.stock_master_item_id || null,
          asset_item_id: item.asset_item_id || null,
          asset_category_id: item.asset_category_id || null,
          source: item.source,
          id: item.id,
        });
      });

    setFormData((prev: any) => {
      const isProj = Boolean(
        prev.is_project_specific || (prev.donations || [])[0]?.is_project_specific,
      );
      const projId =
        (prev.is_project_specific ? prev.restricted_project_id : null) ||
        (prev.donations || [])[0]?.restricted_project_id ||
        null;

      const itemsWithProject = newItems.map((item) => ({
        ...item,
        is_project_specific: isProj,
        restricted_project_id: isProj ? projId : null,
      }));

      return {
        ...prev,
        donation_items: itemsWithProject,
      };
    });
    handleClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/60 px-4">
      <div className="w-full max-w-5xl rounded-lg bg-white shadow-xl dark:bg-gray-900">

        {/* Header */}
        <div className="flex flex-col gap-3 border-b border-gray-200 px-5 py-4 dark:border-gray-700 md:flex-row md:items-center md:justify-between">
          <div>
            <h5 className="text-base font-semibold text-gray-900 dark:text-gray-100">
              Add In-Kind Items
            </h5>
          </div>
          <div className="flex items-center gap-2">
            <input
              value={itemsFilter}
              onChange={(e) => setItemsFilter(e.target.value)}
              placeholder="Search item or category"
              className="form-input w-56 text-sm"
            />
            <button
              type="button"
              onClick={handleClose}
              className="inline-flex h-9 w-9 items-center justify-center rounded-md text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
              title="Close"
            >
              <i className="mgc_close_line text-lg" />
            </button>
          </div>
        </div>

        {/* Sub-tabs */}
        <div className="flex border-b border-gray-200 dark:border-gray-700 px-5">
          <button
            type="button"
            onClick={() => handleTabSwitch("consumable")}
            className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
              activeSubTab === "consumable"
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            <i className="mgc_box_line" />
            Consumable
            <span className="ml-1 rounded-full bg-blue-100 px-2 py-0.5 text-xs text-blue-700">
              {consumableItems.length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => handleTabSwitch("non-consumable")}
            className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
              activeSubTab === "non-consumable"
                ? "border-purple-600 text-purple-600"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            <i className="mgc_computer_line" />
            Non-Consumable
            <span className="ml-1 rounded-full bg-purple-100 px-2 py-0.5 text-xs text-purple-700">
              {nonConsumableItems.length}
            </span>
          </button>
        </div>

        {/* Sub-tab hint - only for non-consumable */}
        {activeSubTab === "non-consumable" && (
          <div className="px-5 py-2 text-xs text-purple-600 bg-purple-50 dark:bg-purple-900/10">
            These items will be registered as Assets (acquisition_type = Donation_InKind) when donation is saved.
          </div>
        )}

        {/* Table */}
        <div className="max-h-[50vh] overflow-y-auto p-5">
          <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-700">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                <tr>
                  <th className="px-3 py-2 text-left">Item</th>
                  <th className="px-3 py-2 text-left">Category Path</th>
                  <th className="px-3 py-2 text-left">Qty</th>
                  <th className="px-3 py-2 text-left">Unit</th>
                  <th className="px-3 py-2 text-center">Select</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {filteredItems.length > 0 ? (
                  filteredItems.map((item: any) => {
                    const key = `${item.source}-${item.id}`;
                    const selected = selectedItemsMap[key] || {
                      selected: false,
                      quantity: 1,
                      unit: "Pcs",
                    };

                    return (
                      <tr
                        key={key}
                        className="hover:bg-gray-50 dark:hover:bg-gray-800/60"
                      >
                        <td className="px-3 py-2 font-medium text-gray-800 dark:text-gray-200">
                          {item.display_name}
                        </td>
                        <td className="px-3 py-2 text-gray-500 text-xs">
                          {item.path}
                        </td>
                        <td className="px-3 py-2">
                          <input
                            type="text"
                            inputMode="numeric"
                            className="form-input w-20 text-sm"
                            value={selected.quantity}
                            onChange={(e) => {
                              const val = e.target.value.replace(/[^0-9]/g, "");
                              setSelectedItemsMap((prev: any) => ({
                                ...prev,
                                [key]: {
                                  ...selected,
                                  quantity: val === "" ? "" : Number(val) || 1,
                                },
                              }));
                            }}
                          />
                        </td>
                        <td className="px-3 py-2">
                          <select
                            className="form-select w-24 text-sm"
                            value={selected.unit}
                            onChange={(e) =>
                              setSelectedItemsMap((prev: any) => ({
                                ...prev,
                                [key]: { ...selected, unit: e.target.value },
                              }))
                            }
                          >
                            {IN_KIND_UNITS.map((unit: any) => (
                              <option key={unit.value} value={unit.value}>
                                {unit.label}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-3 py-2 text-center">
                          <input
                            type="checkbox"
                            className="rounded border-gray-300"
                            checked={Boolean(selected.selected)}
                            onChange={(e) =>
                              setSelectedItemsMap((prev: any) => ({
                                ...prev,
                                [key]: {
                                  ...selected,
                                  selected: e.target.checked,
                                },
                              }))
                            }
                          />
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-gray-400">
                      {activeSubTab === "consumable"
                        ? "No consumable items found in Stock Master. Add items in Stock Master first."
                        : "No non-consumable categories found. Add categories in Asset Management first."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-gray-200 px-5 py-4 dark:border-gray-700">
          <p className="text-sm text-gray-500">
            {selectedCount} item{selectedCount === 1 ? "" : "s"} selected
            {selectedCount > 0 && (() => {
              const selectedVals = Object.entries(selectedItemsMap).filter(([, val]: any) => val.selected);
              const hasStock = selectedVals.some(([k]) => k.startsWith("stock-"));
              const hasAsset = selectedVals.some(([k]) => k.startsWith("asset-"));
              let destination = "";
              if (hasStock && hasAsset) destination = "Stock & Assets";
              else if (hasStock) destination = "Stock";
              else if (hasAsset) destination = "Assets";
              return (
                <span className="ml-2 text-xs text-blue-600 dark:text-blue-400">
                  → will go to {destination}
                </span>
              );
            })()}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleClose}
              className="btn rounded-md bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-200"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleAddSelected}
              disabled={selectedCount === 0}
              className={`btn rounded-md px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50 ${
                activeSubTab === "consumable"
                  ? "bg-blue-600 hover:bg-blue-700"
                  : "bg-purple-600 hover:bg-purple-700"
              }`}
            >
              Add Selected
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InKindItemModal;
