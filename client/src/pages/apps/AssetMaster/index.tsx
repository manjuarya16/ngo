import { useEffect, useMemo, useState } from "react";
import { PageBreadcrumb, Preloader } from "@/components";
import { useAssetStore } from "@/store/assetStore";
import {
  showConfirmDialog,
  handleSuccessResponse,
  handleErrorResponse,
} from "@/utils/swalAlert";
import CategoryForm from "./components/CategoryForm";
import AssetItemForm from "./components/AssetItemForm";
import StatusBadge from "./components/StatusBadge";
import type {
  AssetMaster,
  AssetItem,
  AssetItemPayload,
} from "@/interface/assetInterface";
import useModuleAccess from "@/hooks/useModuleAccess";

const AssetMasterApp = () => {
  const {
    assetMasters,
    assetItems,
    loading,
    fetchAllAssetMaster,
    addAssetMaster,
    updateAssetMaster,
    deleteAssetMaster,
    fetchAssetItems,
    addAssetItem,
    updateAssetItem,
    deleteAssetItem,
  } = useAssetStore();

  const [openCategoryId, setOpenCategoryId] = useState<number | null>(null);
  const [showCatForm, setShowCatForm] = useState(false);
  const [editingCat, setEditingCat] = useState<AssetMaster | null>(null);
  const [showItemForm, setShowItemForm] = useState<{
    categoryId: number;
    categoryName: string;
  } | null>(null);
  const [editingItem, setEditingItem] = useState<AssetItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");

  const { can_add, can_update, can_delete } = useModuleAccess("asset-master");

  useEffect(() => {
    fetchAllAssetMaster();
    fetchAssetItems();
  }, []);

  const root = useMemo(
    () => assetMasters.find((m) => m.parent_id === null),
    [assetMasters],
  );
  const categories = useMemo(
    () =>
      assetMasters.filter(
        (m) => root && m.parent_id === root.id && m.status === "A",
      ),
    [assetMasters, root],
  );
  const filteredCategories = useMemo(
    () =>
      categories.filter(
        (c) =>
          !search || c.type_name.toLowerCase().includes(search.toLowerCase()),
      ),
    [categories, search],
  );
  const itemsByCategory = useMemo(() => {
    const map: Record<number, AssetItem[]> = {};
    assetItems.forEach((item) => {
      if (item.category_id)
        map[item.category_id] = [...(map[item.category_id] || []), item];
    });
    return map;
  }, [assetItems]);

  const handleSaveCat = async (name: string, desc: string, status: string) => {
    setSaving(true);
    try {
      // Ensure a Root node exists for this org before adding a category
      let rootId = root?.id;
      if (!rootId) {
        await addAssetMaster({
          parent_id: null,
          type_name: "Root",
          description: "Root",
          status: "A",
        });
        await fetchAllAssetMaster();
        // root is now refreshed via the store, but we need the new root id
        const refreshedRoot = useAssetStore
          .getState()
          .assetMasters.find((m) => m.parent_id === null);
        rootId = refreshedRoot?.id;
      }

      if (!rootId) {
        throw new Error("Failed to initialize asset master root for this organization.");
      }

      if (editingCat) {
        await updateAssetMaster({
          id: editingCat.id,
          parent_id: rootId,
          type_name: name,
          description: desc,
          status,
        });
        handleSuccessResponse("Asset Category", "updated", null);
      } else {
        await addAssetMaster({
          parent_id: rootId,
          type_name: name,
          description: desc,
          status,
        });
        handleSuccessResponse("Asset Category", "created", null);
      }
      setShowCatForm(false);
      setEditingCat(null);
    } catch (error) {
      handleErrorResponse(
        "Asset Category",
        editingCat ? "update" : "add",
        error,
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCat = async (cat: AssetMaster) => {
    const res = await showConfirmDialog(
      "Delete Category?",
      `"${cat.type_name}" will be marked inactive.`,
    );
    if (!res.isConfirmed) return;
    await deleteAssetMaster(cat.id);
    handleSuccessResponse("Asset Category", "deleted", null);
  };

  const handleSaveItem = async (data: AssetItemPayload) => {
    setSaving(true);
    try {
      if (editingItem) {
        await updateAssetItem({
          ...data,
          id: editingItem.id,
          code: editingItem.code,
        });
        handleSuccessResponse("Asset Item", "updated", null);
      } else {
        await addAssetItem(data);
        handleSuccessResponse("Asset Item", "created", null);
      }
      setShowItemForm(null);
      setEditingItem(null);
    } catch (error) {
      handleErrorResponse("Asset Item", editingItem ? "update" : "add", error);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteItem = async (item: AssetItem) => {
    const res = await showConfirmDialog(
      "Delete Item?",
      `"${item.name}" will be deactivated.`,
    );
    if (!res.isConfirmed) return;
    await deleteAssetItem(item.id);
    handleSuccessResponse("Asset Item", "deleted", null);
  };

  const totalItems = assetItems.filter((i) => i.status === "A").length;
  const totalQty = assetItems
    .filter((i) => i.status === "A")
    .reduce((acc, i) => acc + Number(i.current_qty || 0), 0);

  return (
    <>
      <PageBreadcrumb
        title="Asset Master"
        name="Asset Master"
        breadCrumbItems={["Apps", "Asset Master"]}
      />
      <div className="mt-6">
        {/* Stats */}
        <div className="grid md:grid-cols-3 grid-cols-1 gap-4 mb-6">
          {[
            {
              label: "Categories",
              value: categories.length,
              icon: "mgc_folder_star_line",
              bg: "bg-success/15",
              color: "text-success",
            },
            {
              label: "Total Items",
              value: totalItems,
              icon: "mgc_box_3_line",
              bg: "bg-primary/15",
              color: "text-primary",
            },
            {
              label: "Total Quantity",
              value: totalQty,
              icon: "mgc_cube_line",
              bg: "bg-warning/15",
              color: "text-warning",
            },
          ].map((s) => (
            <div key={s.label} className="card">
              <div className="flex items-center gap-4 p-5">
                <div
                  className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded ${s.bg}`}
                >
                  <i className={`${s.icon} text-2xl ${s.color}`} />
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-gray-800 dark:text-gray-200">
                    {s.value}
                  </h3>
                  <p className="text-sm text-gray-500">{s.label}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Search Filter */}
        <div className="mb-4 relative w-64">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="form-input pe-10 text-sm w-full"
            placeholder="Search categories..."
          />
          <span className="absolute inset-y-0 end-3 flex items-center text-slate-400">
            <i className="mgc_search_line text-lg" />
          </span>
        </div>

        {/* Button */}
        <div className="mb-5">
          {can_add && (
            <button
              type="button"
              onClick={() => {
                setEditingCat(null);
                setShowCatForm(true);
                setShowItemForm(null);
              }}
              className="btn bg-blue-600 text-white"              >
              <i className="mgc_add_circle_line me-2"></i>
              Add Category
            </button>
          )}
        </div>

        {showCatForm && (
          <CategoryForm
            editing={editingCat}
            onSave={handleSaveCat}
            onCancel={() => {
              setShowCatForm(false);
              setEditingCat(null);
            }}
            saving={saving}
          />
        )}
        {showItemForm && (
          <AssetItemForm
            categoryId={showItemForm.categoryId}
            categoryName={showItemForm.categoryName}
            editing={editingItem}
            onSave={handleSaveItem}
            onCancel={() => {
              setShowItemForm(null);
              setEditingItem(null);
            }}
            saving={saving}
          />
        )}

        {/* Category tree */}
        {loading ? (
          <div className="card flex justify-center p-8">
            <Preloader />
          </div>
        ) : filteredCategories.length === 0 ? (
          <div className="card p-10 text-center text-gray-500">
            <i className="mgc_box_3_line mb-3 block text-5xl opacity-40" />
            No categories found. Add a category to get started.
          </div>
        ) : (
          <div className="space-y-4">
            {filteredCategories.map((cat) => {
              const isOpen = openCategoryId === cat.id;
              const items = itemsByCategory[cat.id] || [];
              return (
                <div key={cat.id} className="card overflow-hidden">
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => setOpenCategoryId(isOpen ? null : cat.id)}
                    onKeyDown={(e) =>
                      (e.key === "Enter" || e.key === " ") &&
                      setOpenCategoryId(isOpen ? null : cat.id)
                    }
                    className="flex cursor-pointer flex-wrap items-center gap-3 p-4 transition hover:bg-success/10"
                  >
                    <i
                      className={`mgc_down_line text-lg text-slate-400 transition ${isOpen ? "" : "-rotate-90"}`}
                    />
                    <span className="inline-flex shrink-0 items-center rounded px-2 py-1 text-[10px] font-bold uppercase tracking-wider bg-success/15 text-success">
                      Category
                    </span>
                    <span className="font-semibold text-gray-900 dark:text-gray-100">
                      {cat.type_name}
                    </span>
                    {cat.description && (
                      <span className="text-xs text-gray-400">
                        — {cat.description}
                      </span>
                    )}
                    <div className="ms-auto flex items-center gap-2">
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {items.length} item{items.length !== 1 ? "s" : ""}
                      </span>
                      {can_add && (
                        <button
                          type="button"
                          title="Add Item"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingItem(null);
                            setShowCatForm(false);
                            setShowItemForm({
                              categoryId: cat.id,
                              categoryName: cat.type_name,
                            });
                          }}
                          className="inline-flex items-center px-1"
                        >
                          <i className="mgc_add_circle_line text-lg text-success hover:text-success/80" />
                        </button>
                      )}
                    </div>
                  </div>

                  {isOpen && (
                    <div className="border-t border-gray-200 dark:border-gray-700">
                      {items.length === 0 ? (
                        <div className="px-11 py-4 text-sm text-gray-500">
                          No items added yet. Click + to add an item.
                        </div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full divide-y divide-gray-200 dark:divide-gray-700 text-sm">
                            <thead className="bg-slate-50 dark:bg-slate-800">
                              <tr>
                                {[
                                  "#",
                                  "Code",
                                  "Item Name",
                                  "Unit",
                                  "Qty",
                                  "Location",
                                  "Status",
                                  "Actions",
                                ].map((h) => (
                                  <th
                                    key={h}
                                    className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase"
                                  >
                                    {h}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 dark:divide-gray-700 bg-white dark:bg-slate-900">
                              {items.map((item, idx) => (
                                <tr
                                  key={item.id}
                                  className="hover:bg-slate-50 dark:hover:bg-slate-800"
                                >
                                  <td className="px-4 py-3 text-gray-500">
                                    {idx + 1}
                                  </td>
                                  <td className="px-4 py-3 font-mono text-xs text-primary">
                                    {item.code}
                                  </td>
                                  <td className="px-4 py-3 font-medium text-gray-800 dark:text-gray-200">
                                    {item.name}
                                  </td>
                                  <td className="px-4 py-3 text-gray-600">
                                    {item.unit}
                                  </td>
                                  <td className="px-4 py-3">
                                    <span className="font-semibold text-success">
                                      {item.current_qty}
                                    </span>
                                  </td>
                                  <td className="px-4 py-3 text-gray-500">
                                    {item.location || "—"}
                                  </td>
                                  <td className="px-4 py-3">
                                    <StatusBadge status={item.status} />
                                  </td>

                                  <td className="px-4 py-3">
                                    <div className="flex gap-2">
                                      {can_update && (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setEditingItem(item);
                                            setShowItemForm({
                                              categoryId: cat.id,
                                              categoryName: cat.type_name,
                                            });
                                            setShowCatForm(false);
                                          }}
                                          className="text-primary"
                                        >
                                          <i className="mgc_edit_line text-lg" />
                                        </button>
                                      )}
                                      {can_delete && (
                                        <button
                                          type="button"
                                          onClick={() => handleDeleteItem(item)}
                                          className="text-danger"
                                        >
                                          <i className="mgc_delete_line text-lg" />
                                        </button>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
};

export default AssetMasterApp;
