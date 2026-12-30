import { useNavigate } from "react-router-dom";
import { Preloader } from "@/components";
import {
  StatCard,
  Pagination,
  EmptyState,
  formatCurrency,
  buildCategoryOptions,
  assetConditionColor,
} from "../helpers.tsx";
import type {
  AssetCondition,
  AssetItemSummary,
  AssetItem,
  AssetCategory,
} from "@/interface/assetInterface";
import useModuleAccess from "@/hooks/useModuleAccess";

const fmtNumber = (value: number | string | null | undefined): string => {
  if (value == null || value === "") return "0";
  const num = Number(value);
  return Number.isNaN(num) ? "0" : num.toLocaleString("en-IN");
};

interface ItemsTabProps {
  items: AssetItem[];
  onEdit: (item: AssetItem) => void;
  onDelete: (item: AssetItem) => void;
  can_update: boolean;
  can_delete: boolean;
}

const ITEMS_PER_PAGE = 20;

const ItemsTab = ({
  items,
  onEdit,
  onDelete,
  can_update,
  can_delete,
}: ItemsTabProps) => {
  const navigate = useNavigate();

  return (
    <>
      <div className="card">
        <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] divide-y divide-slate-200 dark:divide-slate-700 text-sm">
              <thead className="bg-slate-50 dark:bg-slate-900">
                <tr>
                  {[
                    "Code",
                    "Item",
                    "Category",
                    "Unit",
                    "Current Quantity",
                    "Location",
                    "Condition",
                    "Status",
                    "Actions",
                  ].map((h) => (
                    <th
                      key={h}
                      className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-700 bg-white dark:bg-slate-900">
                {items.length ? (
                  items.map((item) => (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors"
                    >
                      <td className="px-4 py-4 text-sm font-medium">
                        <button
                          type="button"
                          onClick={() =>
                            navigate(
                              `/apps/asset-management/history/${item.id}`,
                            )
                          }
                          className="text-primary hover:underline font-mono font-semibold"
                          title="View Item History"
                        >
                          {item.code}
                        </button>
                      </td>
                      <td className="px-4 py-4 text-sm text-slate-900 dark:text-slate-100 font-medium">
                        {item.name}
                      </td>
                      <td className="px-4 py-4 text-sm text-slate-600 dark:text-slate-300">
                        {item.category_name || "—"}
                      </td>
                      <td className="px-4 py-4 text-sm text-slate-600 dark:text-slate-300">
                        {item.unit || "Nos"}
                      </td>
                      <td className="px-4 py-4 text-sm font-semibold text-slate-900 dark:text-white">
                        {fmtNumber(item.current_qty)} {item.unit || "Nos"}
                      </td>
                      <td className="px-4 py-4 text-sm text-slate-600 dark:text-slate-300">
                        {item.location || "—"}
                      </td>
                      <td className="px-4 py-4 text-sm">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded text-xs font-medium ${assetConditionColor[item.condition as AssetCondition] || "bg-gray-100 text-gray-700"}`}
                        >
                          {item.condition || "Good"}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-sm">
                        <span
                          className={`inline-flex px-2.5 py-1 rounded text-xs font-medium ${item.status === "Inactive" || item.status === "I" ? "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300" : "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"}`}
                        >
                          {item.status === "Inactive" || item.status === "I"
                            ? "Inactive"
                            : "Active"}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-sm">
                        <div className="flex items-center gap-1">
                          {can_update && (
                            <button
                              type="button"
                              onClick={() => onEdit(item)}
                              title="Edit"
                              className="p-1.5 rounded-lg text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/30 transition-colors"
                            >
                              <i className="mgc_edit_line text-base" />
                            </button>
                          )}
                          {can_delete && (
                            <button
                              type="button"
                              onClick={() => onDelete(item)}
                              title="Delete"
                              disabled={
                                item.status === "Inactive" ||
                                item.status === "I"
                              }
                              className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors disabled:opacity-40"
                            >
                              <i className="mgc_delete_line text-base" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              navigate(
                                `/apps/asset-management/history/${item.id}`,
                              )
                            }
                            className="p-1.5 rounded-lg text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors"
                            title="View History"
                          >
                            <i className="mgc_eye_2_line text-base" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <EmptyState
                    message="No asset items found"
                    icon="mgc_box_3_line"
                  />
                )}
              </tbody>
            </table>
          </div>
      </div>
    </>
  );
};

export default ItemsTab;
