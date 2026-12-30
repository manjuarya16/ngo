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
      <div className="mt-6">
        <div className="card p-6">
          <form onSubmit={handleSubmit}>
            <div className="grid md:grid-cols-2 grid-cols-1 gap-4">
              {false && (
                <Input
                  label="Code"
                  value={form.code || ""}
                  placeholder="Auto: ITM-001"
                  onChange={(v) => setForm({ ...form, code: v })}
                />
              )}
              <Input
                label="Item Name *"
                value={form.name}
                error={errors.name}
                onChange={(v) => {
                  setForm({ ...form, name: v });
                  if (errors.name) setErrors((prev) => ({ ...prev, name: "" }));
                }}
              />
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Items Category
                </label>
                <select
                  value={String(form.benefit_category_id ?? "")}
                  className="form-select w-full text-sm"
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
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Stock Item
                </label>
                <select
                  value={String(form.benefit_item_id ?? "")}
                  className="form-select w-full text-sm"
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
              {!form.id && (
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
              )}
              <Input
                label="Location"
                value={form.location || ""}
                onChange={(v) => setForm({ ...form, location: v })}
              />
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Status
                </label>
                <select
                  value={form.status || "Active"}
                  className="form-select w-full text-sm"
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
            <div className="flex justify-start gap-3 mt-6">
              <button
                type="submit"
                className="inline-flex items-center rounded-md border border-transparent bg-green-500 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-green-600"
              >
                {form.id ? "Update Item" : "Add Item"}
              </button>
              <button
                type="button"
                className="inline-flex items-center rounded-md border border-transparent bg-gray-400 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-gray-500"
                onClick={() => navigate("/apps/stock-management")}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default CreateItem;
