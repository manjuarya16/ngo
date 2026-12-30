import { PageBreadcrumb, Preloader } from "../../../../components";
import { ProjectMasterFormFields } from "./fields";
import { useProjectMasterCreateHandlers } from "../hooks/useProjectMasterCreateHandlers";

const ProjectsMasterCreate = () => {
  const {
    editId,
    formData,
    errors,
    isSubmitting,
    isFetchingMaster,
    handleMasterTypeChange,
    handleRowChange,
    handleAddRow,
    handleRemoveRow,
    handleSubmit,
  } = useProjectMasterCreateHandlers();

  if (isFetchingMaster) {
    return (
      <div className="flex justify-center items-center h-screen">
        <Preloader />
      </div>
    );
  }

  return (
    <div>
      <PageBreadcrumb
        title={editId ? "Edit Project Master" : "Create Project Master"}
        name={editId ? "Edit Project Master" : "Create Project Master"}
        breadCrumbItems={[
          "Apps",
          "Projects Master",
          editId ? "Edit" : "Create",
        ]}
      />

      <form onSubmit={handleSubmit} className="space-y-6 mt-6">
        <ProjectMasterFormFields
          data={formData}
          onMasterTypeChange={handleMasterTypeChange}
          onRowChange={handleRowChange}
          onAddRow={handleAddRow}
          onRemoveRow={handleRemoveRow}
          errors={errors}
          isEdit={Boolean(editId)}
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
                {editId ? "Updating..." : "Saving..."}
              </>
            ) : editId ? (
              "Update"
            ) : (
              "Save"
            )}
          </button>
          <button
            type="button"
            onClick={() => window.history.back()}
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

export default ProjectsMasterCreate;
