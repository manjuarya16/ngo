import { useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { PageBreadcrumb, Preloader } from "../../../../components";
import { useBeneficiaryMasterStore } from "@/store/beneficiaryMasterStore";

const BeneficiaryMasterDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { selectedMaster, loading, categories, getMasterById, getCategories } =
    useBeneficiaryMasterStore();

  useEffect(() => {
    if (id) {
      getMasterById(id);
    }
  }, [id, getMasterById]);

  useEffect(() => {
    if (categories.length === 0) {
      getCategories();
    }
  }, [categories.length, getCategories]);

  if (id && !selectedMaster && !loading) {
    return (
      <div className="p-6">
        <PageBreadcrumb
          title="Beneficiary Master Detail"
          name="Beneficiary Master Detail"
          breadCrumbItems={["Apps", "Beneficiary Master", "Detail"]}
        />
        <div className="card p-6 text-center">
          <p className="text-gray-600 dark:text-gray-400">
            Unable to load beneficiary master details for ID {id}.
          </p>
          <button
            onClick={() => navigate("/apps/beneficiary-master")}
            className="btn bg-primary/20 text-sm font-medium text-primary hover:text-white hover:bg-primary mt-4"
          >
            Back to List
          </button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <Preloader />
      </div>
    );
  }

  if (!selectedMaster) {
    return (
      <div>
        <PageBreadcrumb
          title="Master Not Found"
          name="Master Not Found"
          breadCrumbItems={["Apps", "Beneficiary Master", "Detail"]}
        />
        <div className="card p-6 text-center">
          <p className="text-gray-600 dark:text-gray-400">
            The requested master record was not found.
          </p>
          <button
            onClick={() => navigate("/apps/beneficiary-master")}
            className="btn bg-primary/20 text-sm font-medium text-primary hover:text-white hover:bg-primary mt-4"
          >
            Back to List
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageBreadcrumb
        title="Beneficiary Master Detail"
        name="Beneficiary Master Detail"
        breadCrumbItems={["Apps", "Beneficiary Master", "Detail"]}
      />

      <div className="mt-6 grid gap-6">
        {/* Basic Information */}
        <div className="card p-6">
          <h5 className="text-xl font-bold mb-4 text-gray-900 dark:text-gray-100">
            Basic Information
          </h5>

          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                ID
              </label>
              <p className="text-gray-900 dark:text-gray-100">
                {selectedMaster.id}
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Type / Item Name
              </label>
              <p className="text-gray-900 dark:text-gray-100">
                {selectedMaster.type_name}
              </p>
            </div>

            {selectedMaster.parent_id && (
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Category Name
                </label>
                <p className="text-gray-900 dark:text-gray-100">
                  {
                    categories.find((cat) => cat.id === selectedMaster.parent_id)
                      ?.type_name || selectedMaster.parent_name || "N/A"
                  }
                </p>
              </div>
            )}
          </div>
        </div>


        {/* Timestamps */}
        {selectedMaster.created_at && (
          <div className="card p-6">
            <h5 className="text-xl font-bold mb-4 text-gray-900 dark:text-gray-100">
              Metadata
            </h5>

            <div className="grid md:grid-cols-1 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Created Date
                </label>
                <p className="text-gray-900 dark:text-gray-100">
                  {new Date(selectedMaster.created_at).toLocaleDateString(
                    "en-US",
                    {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    }
                  )}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="card p-6 flex justify-start gap-3">
          <button
            onClick={() => navigate("/apps/beneficiary-master")}
            className="btn bg-dark/25 text-sm font-medium text-slate-900 dark:text-slate-200/70 hover:text-white hover:bg-dark/90"
          >
            Back
          </button>
        </div>
      </div>
    </div>
  );
};

export default BeneficiaryMasterDetail;

