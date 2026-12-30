import { useNavigate } from "react-router-dom";
import { PageBreadcrumb, Preloader } from "../../../../components";
import { DonationMasterFormFields } from "./fields";
import { useCreateDonationMaster } from "./useCreateDonationMaster";

const DonationsMasterCreate = () => {
  const navigate = useNavigate();
  const {
    editId,
    formData,
    errors,
    isSubmitting,
    isFetchingMaster,
    fetchError,
    isParentCategoryEdit,
    handleChange,
    handleTypeNameChange,
    handleAddType,
    handleRemoveType,
    handleSubmit,
    handleCancel,
  } = useCreateDonationMaster();

  if (isFetchingMaster) {
    return (
      <div className="flex justify-center items-center h-screen">
        <Preloader />
      </div>
    );
  }

  if (fetchError) {
    return (
      <div className="p-6">
        <PageBreadcrumb
          title="Edit Donations Master"
          name="Edit Donations Master"
          breadCrumbItems={["Apps", "Donations Master", "Edit"]}
        />
        <div className="card p-6 text-center">
          <p className="text-red-600 dark:text-red-400">{fetchError}</p>
          <button
            onClick={() => navigate("/apps/donations-master")}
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
        title={editId ? "Edit Donations Master" : "Create Donations Master"}
        name={editId ? "Edit Donations Master" : "Create Donations Master"}
        breadCrumbItems={["Apps", "Donations Master", editId ? "Edit" : "Create"]}
      />

      <form onSubmit={handleSubmit} className="space-y-6 mt-6">
        <DonationMasterFormFields
          data={formData}
          onChange={handleChange}
          onTypeNameChange={handleTypeNameChange}
          onAddType={handleAddType}
          onRemoveType={handleRemoveType}
          errors={errors}
          isEdit={!!editId}
          isParentCategoryEdit={isParentCategoryEdit}
        />

        <div className="card p-6 flex justify-start gap-3">
          <button
            type="submit"
            className="inline-flex items-center rounded-md border border-transparent bg-green-500 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-green-600 disabled:opacity-50"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <span className="inline-block animate-spin me-2">⌛</span>
                {editId ? "Updating..." : "Creating..."}
              </>
            ) : editId ? (
              "Update"
            ) : (
              "Save"
            )}
          </button>
          <button
            type="button"
            onClick={handleCancel}
            className="inline-flex items-center rounded-md border border-transparent bg-gray-400 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-gray-500"
            disabled={isSubmitting}
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
};

export default DonationsMasterCreate;
