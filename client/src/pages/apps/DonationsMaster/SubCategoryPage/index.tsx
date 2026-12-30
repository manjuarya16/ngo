import { useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { PageBreadcrumb, Preloader } from "../../../../components";
import { useDonationMasterStore } from "@/store/donationMasterStore";
import SubCategoryTable from "../components/SubCategoryTable";
import type { DonationMaster } from "@/interface/donationMasterInterface";
import useModuleAccess from "@/hooks/useModuleAccess";

const buildAncestorTrail = (
  nodeId: number,
  allMasters: DonationMaster[],
): DonationMaster[] => {
  const trail: DonationMaster[] = [];
  let current = allMasters.find((m) => m.id === nodeId);
  while (current) {
    trail.unshift(current);
    const parentId = current.parent_id;
    current =
      parentId != null ? allMasters.find((m) => m.id === parentId) : undefined;
  }
  return trail;
};

const SubCategoryPage = () => {
  const { categoryId } = useParams<{ categoryId: string }>();
  const navigate = useNavigate();
  const {
    masters,
    subItems,
    loading,
    getAllMasters,
    getSubItemsByParent,
    deleteMaster,
  } = useDonationMasterStore();

  const { can_add, can_update, can_delete } =
    useModuleAccess("donations-master");

  useEffect(() => {
    if ((masters || []).length === 0) {
      getAllMasters();
    }
  }, []);

  useEffect(() => {
    if (categoryId) {
      getSubItemsByParent(categoryId);
    }
  }, [categoryId]);

  const currentNodeId = categoryId ? parseInt(categoryId) : null;
  const currentNode =
    currentNodeId != null
      ? (masters || []).find((m) => m.id === currentNodeId)
      : null;

  const trail =
    currentNodeId != null
      ? buildAncestorTrail(currentNodeId, masters || [])
      : [];

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <Preloader />
      </div>
    );
  }

  return (
    <div>
      <PageBreadcrumb
        title={currentNode ? `${currentNode.type_name} — Values` : "Values"}
        name={currentNode?.type_name ?? "Values"}
        breadCrumbItems={[
          "Apps",
          "Donations Master",
          ...trail.map((t) => t.type_name ?? ""),
        ]}
      />

      <div className="mt-6 card">
        {/* Header with breadcrumb trail + Add button */}
        <div className="flex flex-wrap justify-between items-center gap-3 p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-2 flex-wrap text-sm">
            <button
              onClick={() => navigate("/apps/donations-master")}
              className="text-primary hover:underline font-medium"
            >
              Donation Master
            </button>
            {trail.map((ancestor, index) => {
              const isLast = index === trail.length - 1;
              return (
                <span key={ancestor.id} className="flex items-center gap-2">
                  <i className="mgc_right_line text-gray-400 text-xs"></i>
                  {isLast ? (
                    <span className="text-gray-700 dark:text-gray-300 font-semibold">
                      {ancestor.type_name}
                    </span>
                  ) : (
                    <button
                      onClick={() =>
                        navigate(`/apps/donations-master/sub/${ancestor.id}`)
                      }
                      className="text-primary hover:underline"
                    >
                      {ancestor.type_name}
                    </button>
                  )}
                </span>
              );
            })}
          </div>
          {can_add && (
            <button
              onClick={() =>
                navigate(`/apps/donations-master/create?parentId=${categoryId}`)
              }
              className="btn bg-blue-600 text-white"
            >
              <i className="mgc_add_circle_line me-2"></i> Add Value
            </button>
          )}
        </div>

        {currentNode ? (
          <SubCategoryTable
            subItems={subItems}
            allMasters={masters || []}
            parentItem={currentNode}
            onDelete={async (id) => {
              await deleteMaster(id);
              await getSubItemsByParent(categoryId!);
            }}
          />
        ) : (
          <div className="p-8 text-center text-gray-500 dark:text-gray-400">
            Item not found.
          </div>
        )}
      </div>
    </div>
  );
};

export default SubCategoryPage;
