import { useNavigate } from "react-router-dom";
import { showConfirmDialog } from "@/utils/swalAlert";
import type { SubCategoryTableProps } from "@/interface/donationMasterInterface";

const SubCategoryTable = ({ subItems, allMasters, parentItem, onDelete }: SubCategoryTableProps) => {
  const navigate = useNavigate();

  const getChildCount = (itemId: number) =>
    allMasters.filter((m) => m.parent_id === itemId).length;

  return (
    <div className="relative overflow-x-auto">
      <table className="w-full divide-y divide-gray-300 dark:divide-gray-700">
        <thead className="bg-slate-300 bg-opacity-20 border-t dark:bg-slate-800">
          <tr>
            <th className="py-3.5 ps-4 pe-3 text-left text-sm font-semibold text-gray-900 dark:text-gray-200 w-12">#</th>
            <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900 dark:text-gray-200">Name</th>
            <th className="px-3 py-3.5 text-center text-sm font-semibold text-gray-900 dark:text-gray-200 w-28">Sub-values</th>
            <th className="px-3 py-3.5 text-center text-sm font-semibold text-gray-900 dark:text-gray-200 w-28">Status</th>
            <th className="px-3 py-3.5 text-center text-sm font-semibold text-gray-900 dark:text-gray-200 w-40">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
          {subItems.length > 0 ? (
            subItems.map((item, index) => {
              const childCount = getChildCount(item.id);
              return (
                <tr
                  key={item.id}
                  className="hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer"
                  onClick={() => navigate(`/apps/donations-master/sub/${item.id}`)}
                >
                  <td className="py-4 ps-4 pe-3 text-sm text-gray-500 dark:text-gray-400">{index + 1}</td>
                  <td className="px-3 py-4 text-sm font-medium text-gray-900 dark:text-gray-200">
                    {item.type_name}
                  </td>
                  <td className="px-3 py-4 text-center">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/apps/donations-master/sub/${item.id}`);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700 hover:bg-blue-200 dark:bg-blue-900/30 dark:text-blue-400"
                    >
                      <i className="mgc_layout_grid_line text-sm"></i>
                      {childCount}
                    </button>
                  </td>
                  <td className="px-3 py-4 text-center">
                    <span className="inline-block px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">
                      Active
                    </span>
                  </td>
                  <td className="px-3 py-4 text-center" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-center gap-2">
                      {item.id !== 19 && item.id !== 20 && parentItem.id !== 18 && (
                        <button
                          onClick={() => navigate(`/apps/donations-master/edit/${item.id}`)}
                          className="btn btn-sm bg-primary/10 text-primary hover:bg-primary hover:text-white px-3 py-1 text-xs"
                          title="Edit"
                        >
                          <i className="mgc_edit_line me-1"></i> Edit
                        </button>
                      )}
                      <button
                        onClick={() => navigate(`/apps/donations-master/sub/${item.id}`)}
                        className="btn btn-sm bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white px-3 py-1 text-xs dark:bg-blue-900/20"
                        title="View Sub-values"
                      >
                        <i className="mgc_right_line me-1"></i> View
                      </button>
                      {item.id !== 19 && item.id !== 20 && parentItem.id !== 18 && (
                        <button
                          onClick={async () => {
                            const res = await showConfirmDialog("Delete?", `"${item.type_name}" will be deleted.`);
                            if (res.isConfirmed) onDelete(item.id);
                          }}
                          className="btn btn-sm bg-danger/10 text-danger hover:bg-danger hover:text-white px-3 py-1 text-xs"
                          title="Delete"
                        >
                          <i className="mgc_delete_line me-1"></i> Delete
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })
          ) : (
            <tr>
              <td colSpan={5} className="py-8 text-center text-gray-500 dark:text-gray-400">
                No values found for <span className="font-medium">{parentItem.type_name}</span>. Click "Add Value" to start.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};

export default SubCategoryTable;
