import type {
  ProjectDetails,
  ProjectDropdownItem,
  ProjectMasterOption,
  ProjectDetailsTabProps,
} from "@/interface/projectManagementInterface";
import { SelectField, TextAreaField } from "../shared/ProjectFormComponents";

const statusOptions = [
  { label: "Draft", value: "draft" },
  { label: "Active", value: "active" },
  { label: "On Hold", value: "on_hold" },
  { label: "Completed", value: "completed" },
  { label: "Closed", value: "closed" },
];

const toOptions = (items: Array<ProjectMasterOption | ProjectDropdownItem>) => {
  const seen = new Set<string>();
  return items
    .map((item) => ({
      label:
        "name" in item && item.name ? item.name : item.label || String(item.id),
      value: String(
        item.value ||
          ("project_master_id" in item && item.project_master_id
            ? item.project_master_id
            : item.id),
      ),
    }))
    .filter((opt) => {
      if (seen.has(opt.value)) return false;
      seen.add(opt.value);
      return true;
    });
};

const ProjectDetailsTab = ({
  data,
  types,
  categories,
  volunteers,
  managers,
  states,
  cities,
  onUpdate,
  onStateChange,
  errors = {},
}: ProjectDetailsTabProps) => {
  const errorList = Object.values(errors);
  const handleBudgetChange = (value: string) => {
    if (value === "") {
      onUpdate({ budget: "" });
      return;
    }

    const numericValue = Number(value);
    if (!Number.isFinite(numericValue)) return;

    onUpdate({ budget: numericValue < 0 ? 0 : numericValue });
  };
  const displayBudget =
    data.budget === "" || data.budget === null || data.budget === undefined
      ? ""
      : Math.max(0, Number(data.budget) || 0);

  return (
    <div className="card p-6">
      {errorList.length > 0 && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 dark:bg-red-900/20 dark:border-red-800 p-3">
          <p className="text-sm font-medium text-red-700 dark:text-red-400 mb-1">Please fix the following errors:</p>
          <ul className="list-disc list-inside space-y-0.5">
            {errorList.map((msg, i) => (
              <li key={i} className="text-xs text-red-600 dark:text-red-400">{msg}</li>
            ))}
          </ul>
        </div>
      )}
      <h3 className="font-semibold mb-6">Project Details</h3>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium mb-1">
            Project Name <span className="text-danger ms-1">*</span>
          </label>
          <input
            type="text"
            className={`form-input w-full${errors.project_name ? " border-red-500 focus:border-red-500 focus:ring-red-500" : ""}`}
            value={data.project_name}
            required
            onChange={(e) => onUpdate({ project_name: e.target.value })}
          />
          {errors.project_name && (
            <p className="text-red-500 text-xs mt-1">{errors.project_name}</p>
          )}
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Project Code</label>
          <input
            type="text"
            className="form-input w-full bg-slate-100 dark:bg-slate-700 cursor-not-allowed"
            value={data.project_code || "Auto-generated on save"}
            disabled
            readOnly
          />
        </div>
        <SelectField
          label="Project Type"
          value={data.project_type_id || data.project_master_id}
          options={toOptions(types)}
          placeholder="Select project type"
          error={errors.project_type_id}
          onChange={(value) =>
            onUpdate({ project_type_id: value, project_master_id: value })
          }
        />
        <SelectField
          label="Project Category"
          value={data.project_category_id}
          options={toOptions(categories)}
          placeholder="Select category"
          error={errors.project_category_id}
          onChange={(value) => onUpdate({ project_category_id: value })}
        />
        <div>
          <label className="block text-sm font-medium mb-1">Location</label>
          <input
            type="text"
            className={`form-input w-full${errors.location ? " border-red-500 focus:border-red-500 focus:ring-red-500" : ""}`}
            value={data.location || ""}
            onChange={(e) => onUpdate({ location: e.target.value })}
          />
          {errors.location && (
            <p className="text-red-500 text-xs mt-1">{errors.location}</p>
          )}
        </div>
        {/* State Dropdown */}
        <div>
          <label className="block text-sm font-medium mb-1">State</label>
          <select
            className="form-select w-full"
            value={
              data.state_id !== undefined && data.state_id !== null
                ? String(data.state_id)
                : ""
            }
            onChange={(e) => {
              const stateId = parseInt(e.target.value) || undefined;
              const selected = states.find((s) => s.id === stateId);
              onUpdate({
                state_id: stateId,
                state: selected?.name || "",
                city_id: undefined,
                district: "",
              });
              onStateChange(stateId);
            }}
          >
            <option value="">Select State</option>
            {states.map((s) => (
              <option key={s.id} value={String(s.id)}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        {/* City Dropdown */}
        <div>
          <label className="block text-sm font-medium mb-1">
            District / City
          </label>
          <select
            className="form-select w-full"
            value={
              data.city_id !== undefined && data.city_id !== null
                ? String(data.city_id)
                : ""
            }
            onChange={(e) => {
              const cityId = parseInt(e.target.value) || undefined;
              const selected = cities.find((c) => c.id === cityId);
              onUpdate({ city_id: cityId, district: selected?.name || "" });
            }}
          >
            <option value="">Select City / District</option>
            {cities.map((c) => (
              <option key={c.id} value={String(c.id)}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <SelectField
          label="Status"
          value={data.project_status || "draft"}
          options={statusOptions}
          error={errors.project_status}
          onChange={(value) =>
            onUpdate({
              project_status: value as ProjectDetails["project_status"],
            })
          }
        />
        <div>
          <label className="block text-sm font-medium mb-1">Start Date</label>
          <input
            type="date"
            className={`form-input w-full${errors.start_date ? " border-red-500 focus:border-red-500 focus:ring-red-500" : ""}`}
            value={data.start_date || ""}
            onChange={(e) => onUpdate({ start_date: e.target.value })}
          />
          {errors.start_date && (
            <p className="text-red-500 text-xs mt-1">{errors.start_date}</p>
          )}
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">End Date</label>
          <input
            type="date"
            className={`form-input w-full${errors.end_date ? " border-red-500 focus:border-red-500 focus:ring-red-500" : ""}`}
            value={data.end_date || ""}
            min={data.start_date || undefined}
            onChange={(e) => onUpdate({ end_date: e.target.value })}
          />
          {errors.end_date && (
            <p className="text-red-500 text-xs mt-1">{errors.end_date}</p>
          )}
        </div>
        <SelectField
          label="Project Manager"
          value={data.project_manager_id}
          options={toOptions(managers)}
          placeholder="Select manager"
          error={errors.project_manager_id}
          onChange={(value) => onUpdate({ project_manager_id: value })}
        />
        <div>
          <label className="block text-sm font-medium mb-1">Total Budget</label>
          <input
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            className={`form-input w-full${errors.budget ? " border-red-500 focus:border-red-500 focus:ring-red-500" : ""}`}
            value={displayBudget}
            onKeyDown={(e) => {
              if (e.key === "-" || e.key === "+" || e.key === "e" || e.key === "E") {
                e.preventDefault();
              }
            }}
            onChange={(e) => handleBudgetChange(e.target.value)}
          />
          {errors.budget && (
            <p className="text-red-500 text-xs mt-1">{errors.budget}</p>
          )}
        </div>
        <div className="md:col-span-2">
          <TextAreaField
            label="Description"
            value={data.description}
            error={errors.description}
            onChange={(value) => onUpdate({ description: value })}
          />
        </div>
      </div>
    </div>
  );
};

export default ProjectDetailsTab;
