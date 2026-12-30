import { useEffect } from "react";
import { useBeneficiaryMasterStore } from "@/store/beneficiaryMasterStore";
import type {
  BeneficiaryMaster,
  FormFieldsProps,
} from "@/interface/beneficiaryMasterInterface";

const buildCategoryOptions = (categories: BeneficiaryMaster[]) => {
  const nodes = new Map<
    number,
    {
      item: BeneficiaryMaster;
      children: Array<{ item: BeneficiaryMaster; children: any[] }>;
    }
  >();

  categories.forEach((category) => {
    nodes.set(category.id, { item: category, children: [] });
  });

  const roots: Array<{ item: BeneficiaryMaster; children: any[] }> = [];

  nodes.forEach((node) => {
    if (node.item.parent_id == null) {
      roots.push(node);
    } else {
      const parentNode = nodes.get(node.item.parent_id);
      if (parentNode) {
        parentNode.children.push(node);
      } else {
        roots.push(node);
      }
    }
  });

  const flattened: Array<{ category: BeneficiaryMaster; depth: number }> = [];

  const traverse = (
    node: { item: BeneficiaryMaster; children: any[] },
    depth: number,
  ) => {
    flattened.push({ category: node.item, depth });
    node.children
      .sort((a, b) => a.item.type_name.localeCompare(b.item.type_name))
      .forEach((child) => traverse(child, depth + 1));
  };

  roots
    .sort((a, b) => a.item.type_name.localeCompare(b.item.type_name))
    .forEach((node) => traverse(node, 0));

  return flattened;
};

export const BeneficiaryMasterFormFields = ({
  data,
  onChange,
  onTypeNameChange,
  onAddType,
  onRemoveType,
  errors = {},
  isEdit = false,
  isParentCategoryEdit = false,
}: FormFieldsProps) => {
  const { categories, loading, getCategories } = useBeneficiaryMasterStore();

  useEffect(() => {
    getCategories();
  }, []);

  const handleCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onChange(e);
  };

  const flattenedCategories = buildCategoryOptions(categories);
  const selectedParent = categories.find(
    (category) => category.id === data.parent_id,
  );
  const isNewCategory = isParentCategoryEdit || !data.parent_id;
  const isParentType = Boolean(selectedParent?.parent_id);
  const typeLabelText = selectedParent
    ? isParentType
      ? "Sub Type / Item Names"
      : "Type / Item Names"
    : "Type / Item Names";
  const parentHint = selectedParent
    ? isParentType
      ? `Selected parent is subtype ${selectedParent.type_name}. Enter its children here.`
      : `Selected parent is category ${selectedParent.type_name}. Enter type/item names here.`
    : "Create a new category and its type(s) here.";

  return (
    <div className="space-y-6">
      {/* Category Section */}
      <div className="card p-6">
        <h5 className="text-xl font-bold mb-4 text-gray-900 dark:text-gray-100">
          Category Selection
        </h5>

        {/* Category Selection */}
        <div className="mb-4">
          <label htmlFor="parent_id" className="block text-sm font-medium mb-2">
            Select Category or Create New <span className="text-red-500 ms-1">*</span>
          </label>
          <select
            id="parent_id"
            name="parent_id"
            value={data.parent_id || ""}
            onChange={handleCategoryChange}
            className="form-select w-full"
            disabled={loading || (isEdit && data.parent_id === null)}
          >
            <option value="">Create New Category</option>
            {flattenedCategories.map(({ category, depth }) => (
              <option key={category.id} value={category.id}>
                {`${"\u00A0".repeat(depth * 4)}${depth ? "└─ " : ""}${category.type_name}`}
              </option>
            ))}
          </select>
          <p className="text-sm text-slate-500 mt-2">{parentHint}</p>
          {errors.parent_id && (
            <p className="text-red-500 text-sm mt-1">{errors.parent_id}</p>
          )}
        </div>
      </div>

      {/* Type/Item Details */}
      <div className="card p-6">
        <h5 className="text-xl font-bold mb-4 text-gray-900 dark:text-gray-100">
          Type / Item Details
        </h5>

        <div className="space-y-4 mb-4">
          {isNewCategory && (
            <div>
              <label
                htmlFor="categoryName"
                className="block text-sm font-medium mb-2"
              >
                Category Name <span className="text-red-500 ms-1">*</span>
              </label>
              <input
                type="text"
                id="categoryName"
                name="categoryName"
                placeholder="Enter category name"
                className="form-input w-full"
                value={data.categoryName || ""}
                onChange={onChange}
              />
              {errors.categoryName && (
                <p className="text-red-500 text-sm mt-1">
                  {errors.categoryName}
                </p>
              )}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium mb-2">
              {typeLabelText} <span className="text-red-500 ms-1">*</span>
            </label>
            {(data.type_names || [""]).map((typeName, index) => (
              <div key={index} className="flex items-center gap-2 mb-2">
                <input
                  type="text"
                  id={`type_name_${index}`}
                  name={`type_names_${index}`}
                  placeholder="e.g., Rice, Wheat, Books"
                  className="form-input w-full"
                  value={typeName || ""}
                  onChange={(e) => onTypeNameChange(index, e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => onRemoveType(index)}
                  className="btn bg-danger/10 text-danger px-3 py-2 hover:bg-danger/20"
                  disabled={(data.type_names?.length || 1) <= 1}
                >
                  Remove
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={onAddType}
              className="btn bg-primary/10 text-primary px-3 py-2 hover:bg-primary/20"
            >
              Add Type
            </button>
            {errors.type_names && (
              <p className="text-red-500 text-sm mt-1">{errors.type_names}</p>
            )}
          </div>
        </div>

        {/* Removed Code, Sort Order, Status, and Description fields as requested */}
      </div>
    </div>
  );
};
