import type {
  ProjectMasterFormEntry,
  ProjectMasterFormState,
  ProjectMasterFieldsProps,
} from "@/interface/projectMasterInterface";
import { validateName } from "./validation";

// Block any character that is not a letter or space
const handleNameKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
  const allowed = /^[a-zA-Z ]$/;
  if (
    e.key.length === 1 &&
    !allowed.test(e.key) &&
    !e.ctrlKey &&
    !e.metaKey
  ) {
    e.preventDefault();
  }
};

const masterTypeOptions = [
  { value: "type", label: "Project Type" },
  { value: "category", label: "Project Category" },
  { value: "budget_category", label: "Budget Category" },
] as const;

export const ProjectMasterFormFields = ({
  data,
  onMasterTypeChange,
  onRowChange,
  onAddRow,
  onRemoveRow,
  errors = {},
  isEdit = false,
}: ProjectMasterFieldsProps) => {
  return (
    <div className="space-y-6">
      <div className="card p-6">
        <div className="space-y-4 mb-6">
          <div>
            <h5 className="text-xl font-bold text-gray-900 dark:text-gray-100">
              Type / Item Names *
            </h5>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Select a master type and add one or more item names.
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-2">
              Select Master Type
            </label>
            <div className="flex flex-wrap gap-2">
              {masterTypeOptions.map((option) => (
                <button
                  type="button"
                  key={option.value}
                  onClick={() => onMasterTypeChange(option.value)}
                  className={`btn px-3 py-2 text-sm ${
                    data.master_type === option.value
                      ? "bg-primary text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
            {errors.master_type && (
              <p className="text-red-500 text-sm mt-2">{errors.master_type}</p>
            )}
          </div>

          <div className="flex items-center justify-between gap-4">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Add one or more item rows below.
            </p>
            {!isEdit && (
              <button
                type="button"
                onClick={onAddRow}
                className="btn bg-secondary/10 text-secondary text-sm font-medium hover:bg-secondary/20"
              >
                Add Type
              </button>
            )}
          </div>
        </div>

        {errors.entries && (
          <p className="text-red-500 text-sm mb-4">{errors.entries}</p>
        )}

        <div className="space-y-4">
          {data.entries.map((entry, index) => {
            const fieldPrefix = `entries.${index}`;
            const nameError = errors[`${fieldPrefix}.name`];
            const statusError = errors[`${fieldPrefix}.status`];

            return (
              <div
                key={`project-master-entry-${index}`}
                className="flex flex-col gap-4 border-b border-slate-200 py-4 last:border-b-0 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="flex-1">
                  <label
                    htmlFor={`name-${index}`}
                    className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-2"
                  >
                    Name *
                  </label>
                  <input
                    type="text"
                    id={`name-${index}`}
                    name="name"
                    placeholder="e.g., Clothing Medical Supplies"
                    value={entry.name}
                    onKeyDown={handleNameKeyDown}
                    onChange={(e) => {
                      // Strip any non-letter/space characters on paste
                      const clean = e.target.value.replace(/[^a-zA-Z ]/g, "");
                      onRowChange(
                        index,
                        "name",
                        clean,
                      );
                    }}
                    className={`form-input w-full ${
                      nameError ? "border-red-500 focus:border-red-500" : ""
                    }`}
                  />
                  <div className="h-5">
                    {nameError && (
                      <p className="text-red-500 text-sm mt-2">{nameError}</p>
                    )}
                  </div>
                </div>

                <div className="w-full sm:w-48">
                  <label
                    htmlFor={`status-${index}`}
                    className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-2"
                  >
                    Status
                  </label>
                  <select
                    id={`status-${index}`}
                    name="status"
                    value={entry.status}
                    onChange={(e) =>
                      onRowChange(
                        index,
                        e.target.name as keyof ProjectMasterFormEntry,
                        e.target.value,
                      )
                    }
                    className="form-select w-full"
                  >
                    <option value="A">Active</option>
                    <option value="I">Inactive</option>
                  </select>
                  <div className="h-5">
                    {statusError && (
                      <p className="text-red-500 text-sm mt-2">{statusError}</p>
                    )}
                  </div>
                </div>

                {!isEdit && data.entries.length > 1 && (
                  <div className="flex items-center justify-end">
                    <button
                      type="button"
                      onClick={() => onRemoveRow(index)}
                      className="btn bg-danger/10 text-danger px-3 py-2 hover:bg-danger/20"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
