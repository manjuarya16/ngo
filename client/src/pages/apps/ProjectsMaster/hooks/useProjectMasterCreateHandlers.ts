import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useProjectMasterStore } from "@/store/projectMasterStore";
import { validateProjectMasterForm } from "../create/validation";
import type {
  ProjectMasterFormEntry,
  ProjectMasterFormState,
} from "@/interface/projectMasterInterface";
import {
  showErrorAlert,
  handleSuccessResponse,
  handleErrorResponse,
} from "@/utils/swalAlert";

const initialFormData: ProjectMasterFormState = {
  master_type: "type",
  entries: [{ name: "", status: "A" }],
};

export const useProjectMasterCreateHandlers = () => {
  const navigate = useNavigate();
  const { id: editIdParam } = useParams<{ id?: string }>();
  const [searchParams] = useSearchParams();
  const editId = editIdParam || searchParams.get("id");

  const {
    selectedMaster,
    getMasterById,
    addMaster,
    updateMaster,
    resetSelectedMaster,
  } = useProjectMasterStore();

  const [formData, setFormData] =
    useState<ProjectMasterFormState>(initialFormData);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isFetchingMaster, setIsFetchingMaster] = useState(false);

  useEffect(() => {
    if (!editIdParam) {
      const queryId = searchParams.get("id");
      if (queryId)
        navigate(`/apps/projects-master/edit/${queryId}`, { replace: true });
    }
  }, [editIdParam, searchParams, navigate]);

  useEffect(() => {
    if (editId) {
      setIsFetchingMaster(true);
      resetSelectedMaster();
      getMasterById(editId).finally(() => setIsFetchingMaster(false));
    } else {
      resetSelectedMaster();
      const requestedType = searchParams.get("type");
      const validTypes = ["type", "category", "budget_category"];
      setFormData({
        ...initialFormData,
        master_type: validTypes.includes(String(requestedType))
          ? (requestedType as "type" | "category" | "budget_category")
          : initialFormData.master_type,
      });
      setErrors({});
    }
  }, [editId, getMasterById, resetSelectedMaster, searchParams]);

  useEffect(() => {
    if (selectedMaster && editId) {
      setFormData({
        master_type: selectedMaster.master_type,
        entries: [
          {
            name: selectedMaster.name,
            status: selectedMaster.is_active ? "A" : "I",
          },
        ],
      });
    }
  }, [selectedMaster, editId]);

  const handleMasterTypeChange = (
    master_type: "type" | "category" | "budget_category",
  ) => {
    setFormData((prev) => ({ ...prev, master_type }));
    setErrors((prev) => {
      const e = { ...prev };
      delete e.master_type;
      return e;
    });
  };

  const handleRowChange = (
    index: number,
    name: keyof ProjectMasterFormEntry,
    value: string,
  ) => {
    setFormData((prev) => {
      const entries = [...prev.entries];
      entries[index] = { ...entries[index], [name]: value };
      return { ...prev, entries };
    });
    setErrors((prev) => {
      const e = { ...prev };
      delete e[`entries.${index}.${name as string}`];
      delete e.entries;
      return e;
    });
  };

  const handleAddRow = () =>
    setFormData((prev) => ({
      ...prev,
      entries: [...prev.entries, { name: "", status: "A" }],
    }));

  const handleRemoveRow = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      entries: prev.entries.filter((_, i) => i !== index),
    }));
    setErrors({});
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = validateProjectMasterForm(formData);
    setErrors(result.errors);
    if (!result.isValid) {
      showErrorAlert(
        "Validation Error",
        "Please fill all required fields correctly.",
      );
      return;
    }
    setIsSubmitting(true);
    try {
      const payloads = formData.entries.map(
        (entry: ProjectMasterFormEntry) => ({
          master_type: formData.master_type,
          name: entry.name,
          status: entry.status.toString().toUpperCase() as "A" | "I",
        }),
      );
      if (editId) {
        await updateMaster({ id: parseInt(editId, 10), ...payloads[0] });
        await handleSuccessResponse("Project Master", "updated", null);
      } else {
        await addMaster(payloads);
        await handleSuccessResponse("Project Master", "created", null);
      }
      navigate("/apps/projects-master");
    } catch (error) {
      handleErrorResponse(
        "Project Master",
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
    handleMasterTypeChange,
    handleRowChange,
    handleAddRow,
    handleRemoveRow,
    handleSubmit,
  };
};
