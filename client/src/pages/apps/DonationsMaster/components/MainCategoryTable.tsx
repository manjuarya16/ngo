import { useNavigate } from "react-router-dom";
import type { MainCategoryTableProps } from "@/interface/donationMasterInterface";
import useModuleAccess from "@/hooks/useModuleAccess";

const MainCategoryTable = ({
  categories,
  allMasters,
}: MainCategoryTableProps) => {
  const navigate = useNavigate();

  const { can_update } = useModuleAccess("donations-master");

  const getSubCount = (categoryId: number) =>
    allMasters.filter((m) => m.parent_id === categoryId).length;

  if (categories.length === 0) {
    return (
      <div className="py-8 text-center text-gray-500 dark:text-gray-400">
        No categories found
      </div>
    );
  }

  return (
    <>
      {/* Mobile card view */}
      <div className="md:hidden space-y-3">
        {categories.map((category, index) => (
          <div
            key={category.id}
            onClick={() => navigate(`/apps/donations-master/sub/${category.id}`)}
            className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4 shadow-sm cursor-pointer"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2">
                <span className="text-xs text-gray-400 mt-0.5">{index + 1}</span>
                <span className="text-sm font-medium text-gray-900 dark:text-gray-200">
                  {category.type_name}
                </span>
              </div>
              <span className="shrink-0 inline-block px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">
                Active
              </span>
            </div>

            <div className="mt-3 flex items-center justify-between">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  navigate(`/apps/donations-master/sub/${category.id}`);
                }}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700 hover:bg-blue-200 dark:bg-blue-900/30 dark:text-blue-400"
              >
                <i className="mgc_layout_grid_line text-sm"></i>
                {getSubCount(category.id)} sub-types
              </button>

              <div
                className="flex items-center gap-1"
                onClick={(e) => e.stopPropagation()}
              >
                {can_update && category.id !== 18 && (
                  <button
                    onClick={() =>
                      navigate(`/apps/donations-master/edit/${category.id}`)
                    }
                    title="Edit Category"
                    className="p-1.5 rounded-lg text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/30"
                  >
                    <i className="mgc_edit_line text-base"></i>
                  </button>
                )}
                <button
                  onClick={() =>
                    navigate(`/apps/donations-master/sub/${category.id}`)
                  }
                  title="View Sub-types"
                  className="p-1.5 rounded-lg text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/30"
                >
                  <i className="mgc_eye_line text-base"></i>
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Desktop table view */}
      <div className="hidden md:block relative overflow-x-auto">
        <table className="w-full divide-y divide-gray-300 dark:divide-gray-700">
          <thead className="bg-slate-300 bg-opacity-20 border-t dark:bg-slate-800">
            <tr>
              <th className="py-3.5 ps-4 pe-3 text-left text-sm font-semibold text-gray-900 dark:text-gray-200 w-12">
                #
              </th>
              <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900 dark:text-gray-200">
                Category Name
              </th>
              <th className="px-3 py-3.5 text-center text-sm font-semibold text-gray-900 dark:text-gray-200 w-28">
                Sub-Types
              </th>
              <th className="px-3 py-3.5 text-center text-sm font-semibold text-gray-900 dark:text-gray-200 w-28">
                Status
              </th>
              <th className="px-3 py-3.5 text-center text-sm font-semibold text-gray-900 dark:text-gray-200 w-40">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
            {categories.map((category, index) => (
              <tr
                key={category.id}
                className="hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer"
                onClick={() =>
                  navigate(`/apps/donations-master/sub/${category.id}`)
                }
              >
                <td className="py-4 ps-4 pe-3 text-sm text-gray-500 dark:text-gray-400">
                  {index + 1}
                </td>
                <td className="px-3 py-4 text-sm font-medium text-gray-900 dark:text-gray-200">
                  {category.type_name}
                </td>
                <td className="px-3 py-4 text-center">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/apps/donations-master/sub/${category.id}`);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700 hover:bg-blue-200 dark:bg-blue-900/30 dark:text-blue-400"
                  >
                    <i className="mgc_layout_grid_line text-sm"></i>
                    {getSubCount(category.id)}
                  </button>
                </td>
                <td className="px-3 py-4 text-center">
                  <span className="inline-block px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">
                    Active
                  </span>
                </td>
                <td
                  className="px-3 py-4 text-center"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center justify-center gap-2">
                    {can_update && category.id !== 18 && (
                      <button
                        onClick={() =>
                          navigate(`/apps/donations-master/edit/${category.id}`)
                        }
                        title="Edit Category"
                        className="p-1.5 rounded-lg text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/30 transition-colors"
                      >
                        <i className="mgc_edit_line text-base"></i>
                      </button>
                    )}
                    <button
                      onClick={() =>
                        navigate(`/apps/donations-master/sub/${category.id}`)
                      }
                      title="View Sub-types"
                      className="p-1.5 rounded-lg text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors"
                    >
                      <i className="mgc_eye_line text-base"></i>
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
};

export default MainCategoryTable;
