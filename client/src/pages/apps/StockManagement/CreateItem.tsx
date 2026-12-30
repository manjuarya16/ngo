import { FormEvent, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { PageBreadcrumb } from "../../../components";
import { useStockStore } from "@/store/stockStore";
import type {
  StockItem,
  StockItemCategory,
  StockUnit,
} from "@/interface/stockInterface";
import { handleErrorResponse, handleSuccessResponse } from "@/utils/swalAlert";
import { categories, units, emptyItem, Input, Select } from "./components";
import { validateStockItemForm, getFirstValidationMessage } from "./validation";
import { detectUnit } from "@/helpers";

const normalizeStatus = (status?: string | null): "Active" | "Inactive" => {
  if (!status) return "Active";
  if (status === "A" || status.toLowerCase() === "active") return "Active";
  if (status === "I" || status.toLowerCase() === "inactive") return "Inactive";
  return "Active";
};

const CreateItem = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    benefitCategories,
    benefitItems,
    fetchBenefitCategories,
    fetchBenefitItems,
    addItem,
    updateItem,
    getItemById,
  } = useStockStore();

  const [form, setForm] = useState<StockItem>(emptyItem);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    fetchBenefitCategories();
    if (id) {
      getItemById(id).then((found) => {
        if (found) {
          setForm({ ...found, status: normalizeStatus(found.status) });
          if (found.benefit_category_id)
            fetchBenefitItems(found.benefit_category_id);
        }
      });
    }
  }, [id, fetchBenefitCategories, fetchBenefitItems, getItemById]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const validation = validateStockItemForm(form);
    const nextErrors = { ...validation.errors };

    if (form.benefit_item_id && !form.benefit_category_id) {
      nextErrors.benefit_category_id =
        "Please select a category for the chosen stock item.";
    }

    if (form.benefit_category_id && !form.benefit_item_id) {
      nextErrors.benefit_item_id =
        "Please select a stock item for the chosen category.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      handleErrorResponse(
        "Stock Item",
        "save",
        getFirstValidationMessage(
          nextErrors,
          "Please check the fields and try again.",
        ),
      );
      return;
    }

    const payload = { ...form, status: normalizeStatus(form.status) };
    const result = form.id ? await updateItem(payload) : await addItem(payload);
    if (result) {
      handleSuccessResponse(
        "Stock Item",
        form.id ? "updated" : "created",
        null,
      );
      navigate("/apps/stock-management");
    }
  };

  return (
    <div>
      <PageBreadcrumb
        title={id ? "Edit Stock Item" : "Add Stock Item"}
        name={id ? "Edit Stock Item" : "Add Stock Item"}
        breadCrumbItems={[
          "Apps",
          "Stock Management",
          id ? "Edit Item" : "Add Item",
        ]}
      />
      <form onSubmit={handleSubmit} className="space-y-6 mt-6 pb-10">
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200/80 dark:border-gray-700 shadow-sm p-6 space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-gray-100 dark:border-gray-700">
            <i className="mgc_box_3_line text-primary text-lg"></i>
            <h6 className="font-bold text-sm uppercase tracking-wider text-gray-800 dark:text-gray-200">
              Stock Item Details
            </h6>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            <div>
              <Input
                label="Item Name *"
                value={form.name}
                error={errors.name}
                onChange={(v) => {
                  setForm({ ...form, name: v });
                  if (errors.name) setErrors((prev) => ({ ...prev, name: "" }));
                }}
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">
                Item Category
              </label>
              <select
                value={String(form.benefit_category_id ?? "")}
                className="form-select w-full"
                onChange={(e) => {
                  const catId = e.target.value
                    ? Number(e.target.value)
                    : null;
                  const selectedCat = benefitCategories.find(
                    (c) => c.id === catId,
                  );
                  const categoryName = selectedCat?.type_name || "";
                  const newUnit = detectUnit(categoryName, "");
                  setForm({
                    ...form,
                    benefit_category_id: catId,
                    benefit_item_id: null,
                    unit: newUnit as StockUnit,
                  });
                  if (catId) fetchBenefitItems(catId);
                  if (errors.benefit_category_id)
                    setErrors((prev) => ({
                      ...prev,
                      benefit_category_id: "",
                    }));
                }}
              >
                <option value="">— None —</option>
                {benefitCategories.map((c) => (
                  <option key={c.id} value={String(c.id)}>
                    {c.type_name}
                  </option>
                ))}
              </select>
              {errors.benefit_category_id && (
                <p className="text-red-500 text-sm mt-1">
                  {errors.benefit_category_id}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">
                Stock Catalog Item
              </label>
              <select
                value={String(form.benefit_item_id ?? "")}
                className="form-select w-full"
                onChange={(e) => {
                  const itemId = e.target.value
                    ? Number(e.target.value)
                    : null;
                  const selectedItem = benefitItems.find(
                    (i) => i.id === itemId,
                  );
                  const selectedCat = benefitCategories.find(
                    (c) => c.id === form.benefit_category_id,
                  );
                  const categoryName = selectedCat?.type_name || "";
                  const itemName =
                    selectedItem?.type_name || selectedItem?.name || "";
                  const newUnit = detectUnit(categoryName, itemName);
                  setForm({
                    ...form,
                    benefit_item_id: itemId,
                    name: itemName,
                    unit: newUnit as StockUnit,
                  });
                  if (errors.benefit_item_id)
                    setErrors((prev) => ({
                      ...prev,
                      benefit_item_id: "",
                    }));
                }}
              >
                <option value="">— Select category first —</option>
                {benefitItems.map((i) => (
                  <option key={i.id} value={String(i.id)}>
                    {i.type_name}
                  </option>
                ))}
              </select>
              {errors.benefit_item_id && (
                <p className="text-red-500 text-sm mt-1">
                  {errors.benefit_item_id}
                </p>
              )}
            </div>

            <div>
              <Select
                label="Unit *"
                value={form.unit}
                options={units}
                error={errors.unit}
                onChange={(v) => {
                  setForm({ ...form, unit: v as StockUnit });
                  if (errors.unit) setErrors((prev) => ({ ...prev, unit: "" }));
                }}
              />
            </div>

            {!form.id && (
              <div>
                <Input
                  label="Opening Stock"
                  type="number"
                  value={form.current_stock || 0}
                  error={errors.current_stock}
                  onChange={(v) => {
                    setForm({ ...form, current_stock: v });
                    if (errors.current_stock)
                      setErrors((prev) => ({ ...prev, current_stock: "" }));
                  }}
                />
              </div>
            )}

            <div>
              <Input
                label="Storage Location"
                value={form.location || ""}
                placeholder="e.g. Warehouse A, Shelf 3"
                onChange={(v) => setForm({ ...form, location: v })}
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">
                Item Status
              </label>
              <select
                value={form.status || "Active"}
                className="form-select w-full"
                onChange={(e) =>
                  setForm({
                    ...form,
                    status: e.target.value as "Active" | "Inactive",
                  })
                }
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>
        </div>

        {/* Action Buttons Bar */}
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200/80 dark:border-gray-700 shadow-sm p-6">
          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              className="px-6 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 text-sm font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 transition shadow-2xs"
              onClick={() => navigate("/apps/stock-management")}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-8 py-2.5 rounded-xl text-sm font-semibold text-white bg-primary hover:bg-primary/90 transition shadow-sm flex items-center gap-2"
            >
              <span>{form.id ? "Save Changes" : "Create Item"}</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default CreateItem;
