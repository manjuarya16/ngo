import { useNavigate } from "react-router-dom";
import type {
  DonationMaster,
  DonationMasterIconStyle,
  DonationMasterStatsProps,
  DonationMasterToolbarProps,
  DonationMasterFiltersProps,
  DonationMasterStatisticsProps,
  DonationMasterListingProps,
  DonationMasterValuesProps,
  DonationMasterSubValuesProps,
} from "@/interface/donationMasterInterface";
import useModuleAccess from "@/hooks/useModuleAccess";

export const DonationMasterStatsCards = ({
  cards,
}: DonationMasterStatsProps) => (
  <div className="grid lg:grid-cols-4 md:grid-cols-2 grid-cols-1 gap-6 mb-6">
    {cards.map((card) => (
      <div key={card.label} className="card">
        <div className="p-5">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-gray-700 text-lg font-semibold mb-2 dark:text-gray-300">
                {card.count}
              </h3>
              <p className="text-gray-500 text-sm dark:text-gray-400">
                {card.label}
              </p>
            </div>
            <div
              className={`w-20 h-20 rounded-full inline-flex items-center justify-center ${card.bg}`}
            >
              <i className={`${card.icon} text-4xl ${card.iconColor}`}></i>
            </div>
          </div>
        </div>
      </div>
    ))}
  </div>
);

export const DonationMasterToolbar = ({
  onAddNew,
}: DonationMasterToolbarProps) => (
  <div className="flex flex-wrap justify-between items-center gap-3 p-6">
    <button
      onClick={onAddNew}
      className="btn bg-blue-600 text-white"
    >
      <i className="mgc_add_circle_line me-3"></i> Add New Category
    </button>
  </div>
);

export const DonationMasterFilters = ({
  categories,
  selectedCategory,
  onCategoryChange,
  selectedStatus,
  onStatusChange,
  searchQuery,
  onSearchChange,
}: DonationMasterFiltersProps) => (
  <div className="grid gap-4 px-6 pb-4 md:grid-cols-3">
    <div>
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
        Main Category
      </label>
      <select
        value={selectedCategory}
        onChange={(e) => onCategoryChange(e.target.value)}
        className="form-select w-full"
      >
        <option value="">All Categories</option>
        {categories.map((cat) => (
          <option key={cat.id} value={cat.type_name}>
            {cat.type_name}
          </option>
        ))}
      </select>
    </div>
    <div>
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
        Status
      </label>
      <select
        value={selectedStatus}
        onChange={(e) => onStatusChange(e.target.value)}
        className="form-select w-full"
      >
        <option value="">All Status</option>
        <option value="A">Active</option>
        <option value="I">Inactive</option>
      </select>
    </div>
    <div>
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
        Search
      </label>
      <div className="relative">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search by category name..."
          className="form-input w-full pe-10"
        />
        <span className="absolute inset-y-0 end-3 flex items-center text-slate-400">
          <i className="mgc_search_line text-lg" />
        </span>
      </div>
    </div>
  </div>
);

const MASTER_ICONS: DonationMasterIconStyle[] = [
  { icon: "mgc_tag_line", bg: "bg-[#EEEDFE]", color: "text-[#534AB7]" },
  { icon: "mgc_group_line", bg: "bg-[#E1F5EE]", color: "text-[#0F6E56]" },
  { icon: "mgc_heart_line", bg: "bg-[#FBEAF0]", color: "text-[#993556]" },
  { icon: "mgc_exchange_line", bg: "bg-[#FAEEDA]", color: "text-[#854F0B]" },
  { icon: "mgc_building_line", bg: "bg-[#E6F1FB]", color: "text-[#185FA5]" },
];

export const DonationsMasterStatistics = ({
  masters,
}: DonationMasterStatisticsProps) => {
  const categories = masters.filter(
    (m: DonationMaster) => m.parent_id === null,
  );
  const total = masters.length;
  const active = masters.filter(
    (m: DonationMaster) => m.status === "active" || m.status === "A",
  ).length;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
      {[
        {
          label: "Total Masters",
          value: total,
          icon: "mgc_list_check_line",
          color: "text-primary",
          bg: "bg-primary/10",
        },
        {
          label: "Categories",
          value: categories.length,
          icon: "mgc_folder_line",
          color: "text-blue-500",
          bg: "bg-blue-50 dark:bg-blue-900/20",
        },
        {
          label: "Active",
          value: active,
          icon: "mgc_check_circle_line",
          color: "text-green-600",
          bg: "bg-green-50 dark:bg-green-900/20",
        },
      ].map(({ label, value, icon, color, bg }) => (
        <div key={label} className="card p-4 flex items-center gap-4">
          <div
            className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${bg}`}
          >
            <i className={`${icon} text-xl ${color}`}></i>
          </div>
          <div>
            <p className="text-xs text-gray-500 dark:text-gray-400">{label}</p>
            <p className="text-xl font-semibold text-gray-800 dark:text-gray-100">
              {value}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
};

export const DonationMasterListing = ({
  searchQuery,
  onSearchChange,
  searchCategory,
  onCategoryChange,
  masters,
  loading,
  onDrillIn,
  onDelete,
}: DonationMasterListingProps) => {
  const navigate = useNavigate();
  const categories = masters.filter(
    (m: DonationMaster) => m.parent_id === null,
  );
  const filtered = categories.filter((c: DonationMaster) => {
    const matchName = c.type_name
      .toLowerCase()
      .includes(searchQuery.toLowerCase());
    const matchCat = searchCategory ? String(c.id) === searchCategory : true;
    return matchName && matchCat;
  });
  const { can_add, can_update, can_delete } =
    useModuleAccess("donations-master");

  return (
    <div className="card">
      <div className="card-header flex flex-wrap items-center justify-between gap-3">
        <h4 className="card-title mb-0 flex items-center gap-2">
          <i className="mgc_settings_4_line text-base"></i> Donation master
        </h4>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            className="form-input w-44 text-sm"
            placeholder="Search master..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
          />
          <select
            className="form-select w-44 text-sm"
            value={searchCategory}
            onChange={(e) => onCategoryChange(e.target.value)}
          >
            <option value="">All categories</option>
            {categories.map((c: DonationMaster) => (
              <option key={c.id} value={String(c.id)}>
                {c.type_name}
              </option>
            ))}
          </select>

          {can_add && (
            <button
              onClick={() => navigate("/apps/donations-master/create")}
              className="btn btn-primary btn-sm"
            >
              <i className="mgc_add_line me-1"></i> Add
            </button>
          )}
        </div>
      </div>
      <div className="card-body p-0">
        <div className="relative overflow-x-auto">
          <table className="w-full text-[13px]">
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
                <th className="py-2.5 ps-4 pe-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 w-10">
                  #
                </th>
                <th className="px-3 py-2.5 text-left text-xs font-medium text-gray-500 dark:text-gray-400">
                  Master name
                </th>
                <th className="px-3 py-2.5 text-center text-xs font-medium text-gray-500 dark:text-gray-400 w-24">
                  Values
                </th>
                <th className="px-3 py-2.5 text-center text-xs font-medium text-gray-500 dark:text-gray-400 w-20">
                  Status
                </th>
                <th className="px-3 py-2.5 text-center text-xs font-medium text-gray-500 dark:text-gray-400 w-20">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700/60">
              {loading ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-10 text-center text-gray-400 text-sm"
                  >
                    Loading...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-10 text-center text-gray-400 text-sm"
                  >
                    No categories found
                  </td>
                </tr>
              ) : (
                filtered.map((master: DonationMaster, index: number) => {
                  const style = MASTER_ICONS[index % MASTER_ICONS.length];
                  const valueCount = masters.filter(
                    (m: DonationMaster) => m.parent_id === master.id,
                  ).length;
                  return (
                    <tr
                      key={master.id}
                      className="hover:bg-gray-50 dark:hover:bg-gray-800/60 cursor-pointer transition-colors"
                      onClick={() => onDrillIn(master)}
                    >
                      <td className="py-3 ps-4 pe-3 text-xs text-gray-400">
                        {index + 1}
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${style.bg}`}
                          >
                            <i
                              className={`${style.icon} text-base ${style.color}`}
                            ></i>
                          </div>
                          <span className="font-medium text-gray-800 dark:text-gray-100">
                            {master.type_name}
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-center">
                        <span className="inline-flex items-center justify-center min-w-[22px] h-5 px-1.5 rounded-full text-[11px] font-medium bg-[#EEEDFE] text-[#3C3489] dark:bg-purple-900/30 dark:text-purple-300">
                          {valueCount}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-center">
                        <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#E1F5EE] text-[#085041] dark:bg-green-900/30 dark:text-green-400">
                          Active
                        </span>
                      </td>
                      <td
                        className="px-3 py-3 text-center"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center justify-center gap-1">
                          {can_update && (
                            <button
                              onClick={() =>
                                navigate(
                                  `/apps/donations-master/edit/${master.id}`,
                                )
                              }
                              className="p-1.5 rounded-lg text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/30 transition-colors"
                              title="Edit"
                            >
                              <i className="mgc_edit_line text-base"></i>
                            </button>
                          )}
                          <button
                            onClick={() => onDrillIn(master)}
                            className="p-1.5 rounded-lg text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors"
                            title="View Sub-categories"
                          >
                            <i className="mgc_right_line text-base"></i>
                          </button>
                          {can_delete && (
                            <button
                              onClick={() => onDelete(master.id)}
                              className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors"
                              title="Delete"
                            >
                              <i className="mgc_delete_line text-base"></i>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export const DonationMasterValues = ({
  category,
  values,
  loading,
  onDrillIn,
  onDelete,
  onBack,
}: DonationMasterValuesProps) => {
  const navigate = useNavigate();
  const { can_add, can_update, can_delete } =
    useModuleAccess("donations-master");

  return (
    <div className="card">
      <div className="card-header">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-xs text-gray-400 mb-1">
              <button
                onClick={onBack}
                className="text-primary hover:underline text-xs"
              >
                Donation master
              </button>
              <span>›</span>
              <span className="text-gray-600 dark:text-gray-300">
                {category.type_name}
              </span>
            </div>
            <h4 className="card-title mb-0">{category.type_name}</h4>
          </div>
          {can_add && (
            <button
              onClick={() => navigate("/apps/donations-master/create")}
              className="btn btn-primary btn-sm"
            >
              <i className="mgc_add_line me-1"></i> Add value
            </button>
          )}
        </div>
      </div>
      <div className="card-body p-0">
        <div className="relative overflow-x-auto">
          <table className="w-full text-[13px]">
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
                <th className="py-2.5 ps-4 pe-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 w-10">
                  #
                </th>
                <th className="px-3 py-2.5 text-left text-xs font-medium text-gray-500 dark:text-gray-400">
                  Value name
                </th>
                <th className="px-3 py-2.5 text-center text-xs font-medium text-gray-500 dark:text-gray-400 w-24">
                  Sub-values
                </th>
                <th className="px-3 py-2.5 text-center text-xs font-medium text-gray-500 dark:text-gray-400 w-20">
                  Status
                </th>
                <th className="px-3 py-2.5 text-center text-xs font-medium text-gray-500 dark:text-gray-400 w-32">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700/60">
              {loading ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-10 text-center text-gray-400 text-sm"
                  >
                    Loading...
                  </td>
                </tr>
              ) : values.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-10 text-center text-gray-400 text-sm"
                  >
                    No values yet. Click "Add value" to start.
                  </td>
                </tr>
              ) : (
                values.map((value: DonationMaster, index: number) => (
                  <tr
                    key={value.id}
                    className="hover:bg-gray-50 dark:hover:bg-gray-800/60 cursor-pointer transition-colors"
                    onClick={() => onDrillIn(value)}
                  >
                    <td className="py-3 ps-4 pe-3 text-xs text-gray-400">
                      {index + 1}
                    </td>
                    <td className="px-3 py-3 font-medium text-gray-800 dark:text-gray-100">
                      {value.type_name}
                    </td>
                    <td className="px-3 py-3 text-center">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDrillIn(value);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-medium bg-[#E6F1FB] text-[#0C447C] border border-[#B5D4F4] hover:bg-[#B5D4F4] dark:bg-blue-900/20 dark:text-blue-300 transition-colors"
                      >
                        <i className="mgc_layout_grid_line text-xs"></i>
                        {value.children_count ?? 0}
                      </button>
                    </td>
                    <td className="px-3 py-3 text-center">
                      <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#E1F5EE] text-[#085041] dark:bg-green-900/30 dark:text-green-400">
                        Active
                      </span>
                    </td>
                    <td
                      className="px-3 py-3 text-center"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-center gap-1">
                        {can_update && (
                          <button
                            onClick={() =>
                              navigate(
                                `/apps/donations-master/edit/${value.id}`,
                              )
                            }
                            className="p-1.5 rounded-lg text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/30 transition-colors"
                            title="Edit"
                          >
                            <i className="mgc_edit_line text-base"></i>
                          </button>
                        )}
                        {can_delete && (
                          <button
                            onClick={() => onDelete(value.id)}
                            className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors"
                            title="Delete"
                          >
                            <i className="mgc_delete_line text-base"></i>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export const DonationMasterSubValues = ({
  category,
  parentValue,
  subValues,
  loading,
  onDelete,
  onBack,
}: DonationMasterSubValuesProps) => {
  const navigate = useNavigate();
  const { can_add, can_update, can_delete } =
    useModuleAccess("donations-master");

  return (
    <div className="card">
      <div className="card-header">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-xs text-gray-400 mb-1">
              <button
                onClick={() => navigate("/apps/donations-master")}
                className="text-primary hover:underline text-xs"
              >
                Donation master
              </button>
              <span>›</span>
              <button
                onClick={onBack}
                className="text-primary hover:underline text-xs"
              >
                {category.type_name}
              </button>
              <span>›</span>
              <span className="text-gray-600 dark:text-gray-300">
                {parentValue.type_name}
              </span>
            </div>
            <h4 className="card-title mb-0">
              {parentValue.type_name} — sub-values
            </h4>
          </div>
          {can_add && (
            <button
              onClick={() => navigate("/apps/donations-master/create")}
              className="btn btn-primary btn-sm"
            >
              <i className="mgc_add_line me-1"></i> Add sub-value
            </button>
          )}
        </div>
      </div>
      <div className="card-body p-0">
        <div className="relative overflow-x-auto">
          <table className="w-full text-[13px]">
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
                <th className="py-2.5 ps-4 pe-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 w-10">
                  #
                </th>
                <th className="px-3 py-2.5 text-left text-xs font-medium text-gray-500 dark:text-gray-400">
                  Sub-value name
                </th>
                <th className="px-3 py-2.5 text-center text-xs font-medium text-gray-500 dark:text-gray-400 w-20">
                  Status
                </th>
                <th className="px-3 py-2.5 text-center text-xs font-medium text-gray-500 dark:text-gray-400 w-28">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700/60">
              {loading ? (
                <tr>
                  <td
                    colSpan={4}
                    className="py-10 text-center text-gray-400 text-sm"
                  >
                    Loading...
                  </td>
                </tr>
              ) : subValues.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="py-10 text-center text-gray-400 text-sm"
                  >
                    No sub-values yet. Click "Add sub-value" to start.
                  </td>
                </tr>
              ) : (
                subValues.map((sub: DonationMaster, index: number) => (
                  <tr
                    key={sub.id}
                    className="hover:bg-gray-50 dark:hover:bg-gray-800/60 transition-colors"
                  >
                    <td className="py-3 ps-4 pe-3 text-xs text-gray-400">
                      {index + 1}
                    </td>
                    <td className="px-3 py-3 font-medium text-gray-800 dark:text-gray-100">
                      {sub.type_name}
                    </td>
                    <td className="px-3 py-3 text-center">
                      <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#E1F5EE] text-[#085041] dark:bg-green-900/30 dark:text-green-400">
                        Active
                      </span>
                    </td>
                    <td className="px-3 py-3 text-center">
                      <div className="flex items-center justify-center gap-1">
                        {can_update && (
                          <button
                            onClick={() =>
                              navigate(`/apps/donations-master/edit/${sub.id}`)
                            }
                            className="p-1.5 rounded-lg text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/30 transition-colors"
                            title="Edit"
                          >
                            <i className="mgc_edit_line text-base"></i>
                          </button>
                        )}
                        {can_delete && (
                          <button
                            onClick={() => onDelete(sub.id)}
                            className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors"
                            title="Delete"
                          >
                            <i className="mgc_delete_line text-base"></i>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
