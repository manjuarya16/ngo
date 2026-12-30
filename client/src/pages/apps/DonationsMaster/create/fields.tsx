import { useEffect } from "react";
import { useDonationMasterStore } from "@/store/donationMasterStore";
import type {
  FormFieldsProps,
  DonationMaster,
  DonationMasterHierarchyOption,
} from "@/interface/donationMasterInterface";

const buildHierarchyOptions = (
  masterList: DonationMaster[],
): DonationMasterHierarchyOption[] => {
  const options: DonationMasterHierarchyOption[] = [];
  const visitedIds = new Set<number>();

  const collectChildren = (parentId: number | null, depth: number) => {
    const children = masterList.filter((item) => item.parent_id === parentId);
    children.forEach((child) => {
      if (visitedIds.has(child.id)) return;
      visitedIds.add(child.id);
      const indentPrefix =
        depth > 0 ? "\u00A0\u00A0".repeat(depth) + "└─ " : "";
      options.push({
        id: child.id,
        type_name: indentPrefix + (child.type_name || ""),
      });
      collectChildren(child.id, depth + 1);
    });
  };

  masterList
    .filter((item) => item.parent_id === null)
    .forEach((topLevel) => {
      if (visitedIds.has(topLevel.id)) return;
      visitedIds.add(topLevel.id);
      options.push({ id: topLevel.id, type_name: topLevel.type_name || "" });
      collectChildren(topLevel.id, 1);
    });

  masterList.forEach((item) => {
    if (!visitedIds.has(item.id)) {
      options.push({ id: item.id, type_name: item.type_name || "" });
    }
  });

  return options;
};

export const DonationMasterFormFields = ({
  data,
  onChange,
  onTypeNameChange,
  onAddType,
  onRemoveType,
  errors = {},
  isEdit = false,
  isParentCategoryEdit = false,
}: FormFieldsProps) => {
  const { masters, loading, getAllMasters } = useDonationMasterStore();

  useEffect(() => {
    getAllMasters();
  }, []);

  const hierarchyOptions = buildHierarchyOptions(masters || []);
  const isNewCategory = isParentCategoryEdit || (!data.parent_id && !isEdit);
  const isCategoryLocked = isEdit && data.parent_id !== null;

  return (
    <div className="space-y-6">
      {/* Category Section */}
      <div className="card p-6">
        <h5 className="text-xl font-bold mb-4 text-gray-900 dark:text-gray-100">
          Category Selection
        </h5>

        <div className="mb-4">
          <label htmlFor="parent_id" className="block text-sm font-medium mb-2">
            Select Category or Create New *
          </label>
          <select
            id="parent_id"
            name="parent_id"
            value={data.parent_id || ""}
            onChange={onChange}
            className="form-select w-full"
            disabled={
              loading || (isEdit && data.parent_id === null) || isCategoryLocked
            }
          >
            <option value="">Create New Category</option>
            {hierarchyOptions.map((option) => (
              <option key={option.id} value={option.id}>
                {option.type_name}
              </option>
            ))}
          </select>
          {errors.parent_id && (
            <p className="text-red-500 text-sm mt-1">{errors.parent_id}</p>
          )}
        </div>
      </div>

      {/* Type / Item Details */}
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
                Category Name *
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
              Type / Item Names *
            </label>
            {(data.type_names || [""]).map((typeName, index) => (
              <div key={index} className="flex items-center gap-2 mb-2">
                <input
                  type="text"
                  id={`type_name_${index}`}
                  name={`type_names_${index}`}
                  placeholder="e.g., Clothing, Medical Supplies, Education Funds"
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
              className="btn bg-blue-600 text-white"
            >
              Add Type
            </button>
            {errors.type_names && (
              <p className="text-red-500 text-sm mt-1">{errors.type_names}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
