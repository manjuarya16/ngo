import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { PageBreadcrumb, Preloader } from "../../../../components";
import { useBeneficiaryMasterStore } from "@/store/beneficiaryMasterStore";
import { BeneficiaryMasterFormFields } from "./fields";
import { validateBeneficiaryMasterForm, type BeneficiaryMasterFormState } from "./validation";
import {
  showErrorAlert,
  handleSuccessResponse,
  handleErrorResponse,
} from "@/utils/swalAlert";

const BeneficiaryMasterCreate = () => {
  const navigate = useNavigate();
  const { id: editIdParam } = useParams<{ id?: string }>();
  const [searchParams] = useSearchParams();
  const editId = editIdParam || searchParams.get("id");
  const [isParentCategoryEdit, setIsParentCategoryEdit] = useState(false);

  const {
    selectedMaster,
    loading,
    getMasterById,
    addMaster,
    updateMaster,
    createCategoryType,
    resetSelectedMaster,
  } = useBeneficiaryMasterStore();

  useEffect(() => {
    if (!editIdParam) {
      const queryId = searchParams.get("id");
      if (queryId) {
        navigate(`/apps/beneficiary-master/edit/${queryId}`, { replace: true });
      }
    }
  }, [editIdParam, searchParams, navigate]);

  const [formData, setFormData] = useState<BeneficiaryMasterFormState>({
    parent_id: null,
    categoryName: "",
    type_names: [""],
    type_name: "",
    code: "",
    sort_order: undefined,
    description: "",
    status: "A",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isFetchingMaster, setIsFetchingMaster] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  useEffect(() => {
    if (editId) {
      setFetchError(null);
      setIsFetchingMaster(true);
      resetSelectedMaster();
      const loadMaster = async () => {
        await getMasterById(editId);
        setIsFetchingMaster(false);
      };
      loadMaster();
    } else {
      setFetchError(null);
      resetSelectedMaster();
      setIsParentCategoryEdit(false);
      setFormData({
        parent_id: null,
        categoryName: "",
        type_names: [""],
        type_name: "",
        code: "",
        sort_order: undefined,
        description: "",
        status: "A",
      });
    }
  }, [editId, getMasterById, resetSelectedMaster]);

  useEffect(() => {
    if (selectedMaster && editId) {
      const isCategoryRow = selectedMaster.parent_id === null;
      setIsParentCategoryEdit(isCategoryRow);

      let normalizedStatus = "A";
      const statusValue = String(selectedMaster.status || "").trim().toLowerCase();
      if (statusValue === "i" || statusValue === "inactive") {
        normalizedStatus = "I";
      }

      setFormData({
        ...selectedMaster,
        categoryName: isCategoryRow ? selectedMaster.type_name : undefined,
        type_names: [selectedMaster.type_name || ""],
        status: normalizedStatus,
      });
    }
  }, [selectedMaster, editId]);

  const validateForm = (): boolean => {
    const result = validateBeneficiaryMasterForm(formData);
    setErrors(result.errors);
    return result.isValid;
  };

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    const { name, value } = e.target;

    if (name === "sort_order") {
      setFormData((prev) => ({
        ...prev,
        [name]: value ? parseInt(value) : undefined,
      }));
    } else if (name === "parent_id") {
      setFormData((prev) => ({
        ...prev,
        [name]: value ? parseInt(value) : null,
      }));
    } else {
      setFormData((prev) => {
        const updated = {
          ...prev,
          [name]: value,
        } as BeneficiaryMasterFormState;

        if (name === "categoryName") {
          updated.type_name = value;
        }

        return updated;
      });
    }

    // Clear error for this field
    if (errors[name]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
  };

  const handleTypeNameChange = (index: number, value: string) => {
    setFormData((prev) => {
      const updated = [...(prev.type_names || [])];
      updated[index] = value;
      return {
        ...prev,
        type_names: updated,
        ...(index === 0 ? { type_name: value } : {}),
      };
    });

    if (errors.type_names) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors.type_names;
        return newErrors;
      });
    }
  };

  const handleAddType = () => {
    setFormData((prev) => ({
      ...prev,
      type_names: [...(prev.type_names || []), ""],
    }));
  };

  const handleRemoveType = (index: number) => {
    setFormData((prev) => {
      const updated = [...(prev.type_names || [])];
      updated.splice(index, 1);
      return {
        ...prev,
        type_names: updated.length ? updated : [""],
      };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      showErrorAlert("Validation Error", "Please fill all required fields");
      return;
    }

    setIsSubmitting(true);

    try {
      const typeNames = formData.type_names?.filter((name) => name?.trim()) || [];
      const typeNameToUpdate = formData.type_name || typeNames[0] || "";

      const payload = {
        parent_id: formData.parent_id,
        type_name: typeNameToUpdate,
        code: formData.code || undefined,
        sort_order: formData.sort_order,
        description: formData.description || "",
        status: (formData.status || "A").toString().toUpperCase(),
      };

      if (editId) {
        await updateMaster({
          id: parseInt(editId),
          ...payload,
        } as any);
        await handleSuccessResponse("Beneficiary Master", "updated", null);
        navigate("/apps/beneficiary-master");
      } else if (!formData.parent_id) {
        await createCategoryType({
          mode: "new",
          category_name: formData.categoryName?.trim() || "",
          category_description: formData.description || "",
          type_names: typeNames,
          description: formData.description || "",
          status: (formData.status || "A").toString().toUpperCase(),
          code: formData.code || undefined,
          sort_order: formData.sort_order,
        });
        await handleSuccessResponse("Beneficiary Master", "created", null);
        navigate("/apps/beneficiary-master");
      } else {
        await createCategoryType({
          mode: "existing",
          category_id: formData.parent_id,
          type_names: typeNames,
          description: formData.description || "",
          status: (formData.status || "A").toString().toUpperCase(),
          code: formData.code || undefined,
          sort_order: formData.sort_order,
        });
        await handleSuccessResponse("Beneficiary Master", "created", null);
        navigate("/apps/beneficiary-master");
      }
    } catch (error) {
      handleErrorResponse("Beneficiary Master", editId ? "update" : "create", error);
      console.error("Error submitting form:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    navigate("/apps/beneficiary-master");
  };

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
          title="Edit Beneficiary Master"
          name="Edit Beneficiary Master"
          breadCrumbItems={["Apps", "Beneficiary Master", "Edit"]}
        />
        <div className="card p-6 text-center">
          <p className="text-red-600 dark:text-red-400">{fetchError}</p>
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
        title={editId ? "Edit Beneficiary Master" : "Create Beneficiary Master"}
        name={
          editId ? "Edit Beneficiary Master" : "Create Beneficiary Master"
        }
        breadCrumbItems={[
          "Apps",
          "Beneficiary Master",
          editId ? "Edit" : "Create",
        ]}
      />

      <form onSubmit={handleSubmit} className="space-y-6 mt-6">
        <BeneficiaryMasterFormFields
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

export default BeneficiaryMasterCreate;

