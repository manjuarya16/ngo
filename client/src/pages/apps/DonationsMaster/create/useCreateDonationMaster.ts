import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useDonationMasterStore } from "@/store/donationMasterStore";
import { validateDonationMasterForm } from "./validation";
import {
  showErrorAlert,
  handleSuccessResponse,
  handleErrorResponse,
} from "@/utils/swalAlert";
import type { DonationMasterFormState } from "@/interface/donationMasterInterface";

const EMPTY_FORM: DonationMasterFormState = {
  parent_id: null,
  categoryName: "",
  type_names: [""],
  type_name: "",
  code: "",
  sort_order: undefined,
  description: "",
  status: "A",
};

export const useCreateDonationMaster = () => {
  const navigate = useNavigate();
  const { id: editIdParam } = useParams<{ id?: string }>();
  const [searchParams] = useSearchParams();

  const editId = editIdParam || searchParams.get("id");
  const prefilledParentId = searchParams.get("parentId");

  const {
    selectedMaster,
    loading,
    getMasterById,
    addMaster,
    updateMaster,
    createCategoryType,
    resetSelectedMaster,
  } = useDonationMasterStore();

  const [formData, setFormData] = useState<DonationMasterFormState>({
    ...EMPTY_FORM,
    parent_id: prefilledParentId ? parseInt(prefilledParentId) : null,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isFetchingMaster, setIsFetchingMaster] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [isParentCategoryEdit, setIsParentCategoryEdit] = useState(false);

  // Redirect ?id= query param to proper edit route
  useEffect(() => {
    if (!editIdParam) {
      const queryId = searchParams.get("id");
      if (queryId)
        navigate(`/apps/donations-master/edit/${queryId}`, { replace: true });
    }
  }, [editIdParam, searchParams, navigate]);

  // Load master for edit or reset for create
  useEffect(() => {
    if (editId) {
      setFetchError(null);
      setIsFetchingMaster(true);
      resetSelectedMaster();
      getMasterById(editId).finally(() => setIsFetchingMaster(false));
    } else {
      setFetchError(null);
      resetSelectedMaster();
      setIsParentCategoryEdit(false);
      setFormData({
        ...EMPTY_FORM,
        parent_id: prefilledParentId ? parseInt(prefilledParentId) : null,
      });
    }
  }, [editId, getMasterById, resetSelectedMaster]);

  // Populate form when selectedMaster loads
  useEffect(() => {
    if (selectedMaster && editId) {
      const isCategoryRow = selectedMaster.parent_id === null;
      setIsParentCategoryEdit(isCategoryRow);
      const statusRaw = String(selectedMaster.status || "")
        .trim()
        .toLowerCase();
      const normalizedStatus =
        statusRaw === "i" || statusRaw === "inactive" ? "I" : "A";
      setFormData({
        ...selectedMaster,
        categoryName: isCategoryRow ? selectedMaster.type_name : undefined,
        type_names: [selectedMaster.type_name || ""],
        status: normalizedStatus,
      });
    }
  }, [selectedMaster, editId]);

  const clearFieldError = (fieldName: string) => {
    if (errors[fieldName]) {
      setErrors((prev) => {
        const updated = { ...prev };
        delete updated[fieldName];
        return updated;
      });
    }
  };

  const validateForm = (): boolean => {
    const result = validateDonationMasterForm(formData);
    setErrors(result.errors);
    return result.isValid;
  };

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) => {
    const { name, value } = e.target;

    if (name === "sort_order") {
      setFormData((prev) => ({
        ...prev,
        sort_order: value ? parseInt(value) : undefined,
      }));
    } else if (name === "parent_id") {
      setFormData((prev) => ({
        ...prev,
        parent_id: value ? parseInt(value) : null,
      }));
    } else {
      setFormData((prev) => {
        const updated = { ...prev, [name]: value } as DonationMasterFormState;
        if (name === "categoryName") updated.type_name = value;
        return updated;
      });
    }

    clearFieldError(name);
  };

  const handleTypeNameChange = (index: number, value: string) => {
    setFormData((prev) => {
      const updatedNames = [...(prev.type_names || [])];
      updatedNames[index] = value;
      return {
        ...prev,
        type_names: updatedNames,
        ...(index === 0 ? { type_name: value } : {}),
      };
    });
    clearFieldError("type_names");
  };

  const handleAddType = () => {
    setFormData((prev) => ({
      ...prev,
      type_names: [...(prev.type_names || []), ""],
    }));
  };

  const handleRemoveType = (index: number) => {
    setFormData((prev) => {
      const updatedNames = [...(prev.type_names || [])];
      updatedNames.splice(index, 1);
      return { ...prev, type_names: updatedNames.length ? updatedNames : [""] };
    });
  };

  const resolveReturnPath = () => {
    const returnParentId =
      prefilledParentId ??
      (formData.parent_id ? String(formData.parent_id) : null);
    return returnParentId
      ? `/apps/donations-master/sub/${returnParentId}`
      : "/apps/donations-master";
  };

  const handleCancel = () => navigate(resolveReturnPath());

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      showErrorAlert("Validation Error", "Please fill all required fields");
      return;
    }

    setIsSubmitting(true);

    try {
      const filteredTypeNames =
        formData.type_names?.filter((name) => name?.trim()) || [];
      const primaryTypeName = formData.type_name || filteredTypeNames[0] || "";
      const normalizedStatus = (formData.status || "A")
        .toString()
        .toUpperCase();

      if (editId) {
        await updateMaster({
          id: parseInt(editId),
          parent_id: formData.parent_id ?? null,
          type_name: primaryTypeName,
          code: formData.code || undefined,
          sort_order: formData.sort_order,
          description: formData.description || "",
          status: normalizedStatus,
        });
        await handleSuccessResponse("Donation Master", "updated", null);
        navigate(resolveReturnPath());
      } else if (!formData.parent_id) {
        await createCategoryType({
          mode: "new",
          category_name: formData.categoryName?.trim() || "",
          category_description: formData.description || "",
          type_names: filteredTypeNames,
          description: formData.description || "",
          status: normalizedStatus,
          code: formData.code || undefined,
          sort_order: formData.sort_order,
        });
        await handleSuccessResponse("Donation Master", "created", null);
        navigate("/apps/donations-master");
      } else {
        await createCategoryType({
          mode: "existing",
          category_id: formData.parent_id,
          type_names: filteredTypeNames,
          description: formData.description || "",
          status: normalizedStatus,
          code: formData.code || undefined,
          sort_order: formData.sort_order,
        });
        await handleSuccessResponse("Donation Master", "created", null);
        navigate(resolveReturnPath());
      }
    } catch (error) {
      handleErrorResponse(
        "Donation Master",
        editId ? "update" : "create",
        error,
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    editId,
    formData,
    errors,
    isSubmitting,
    isFetchingMaster,
    fetchError,
    isParentCategoryEdit,
    loading,
    handleChange,
    handleTypeNameChange,
    handleAddType,
    handleRemoveType,
    handleSubmit,
    handleCancel,
  };
};
