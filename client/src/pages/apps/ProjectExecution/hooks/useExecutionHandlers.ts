import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useProjectManagementStore } from "@/store/projectManagementStore";
import { useStockStore } from "@/store/stockStore";
import type {
  ProjectDocument,
  ProjectMilestone,
  ProjectStockIssue,
  ProjectTask,
} from "@/interface/projectManagementInterface";
import type { StockOut } from "@/interface/stockInterface";
import {
  formatCurrency,
  numberValue,
  today,
} from "../../Projects/components/shared/ProjectFormComponents";
import {
  handleErrorResponse,
  handleSuccessResponse,
  showConfirmDialog,
  showErrorAlert,
} from "@/utils/swalAlert";
import {
  validateStockIssue,
  validateMilestones,
  validateTasks,
  validateDocuments,
  getFirstValidationMessage,
} from "../validation";

export const useExecutionHandlers = (id: string | undefined) => {
  const navigate = useNavigate();
  const { selectedProject, loading, getProjectById, saveTab, getProjectStockOut } =
    useProjectManagementStore();
  const { items, getItems, getStockOut, addStockOut, deleteStockOut } = useStockStore();

  const [currentTab, setCurrentTab] = useState(0);
  const [milestones, setMilestones] = useState<ProjectMilestone[]>([]);
  const [tasks, setTasks] = useState<ProjectTask[]>([]);
  const [documents, setDocuments] = useState<ProjectDocument[]>([]);
  const [projectStockOut, setProjectStockOut] = useState<StockOut[]>([]);
  const [stockIssue, setStockIssue] = useState<ProjectStockIssue>({
    issue_date: today(),
    purpose: "Project Issue",
  });
  const [savedTabs, setSavedTabs] = useState<Set<number>>(new Set());
  const [isSaving, setIsSaving] = useState(false);

  const fetchProjectStock = async (projectUuid: string) => {
    const data = await getProjectStockOut(projectUuid);
    setProjectStockOut(data);
  };

  useEffect(() => {
    getItems();
    getStockOut();
  }, []);

  useEffect(() => {
    if (id) getProjectById(id);
    else navigate("/apps/projects");
  }, [id]);

  useEffect(() => {
    if (!selectedProject) return;
    setMilestones(selectedProject.milestones || []);
    setTasks(selectedProject.tasks || []);
    setDocuments(selectedProject.documents || []);
    if (selectedProject.project_id)
      fetchProjectStock(selectedProject.project_id);
  }, [selectedProject]);

  useEffect(() => {
    if (!selectedProject) return;
    if (selectedProject.project_status !== "active") {
      showErrorAlert(
        "Execution Locked",
        "Project Execution is available only for active projects.",
      ).then(() => navigate("/apps/projects"));
    }
  }, [selectedProject, navigate]);

  const saveCurrentTab = async () => {
    if (!id || currentTab === 3 || currentTab === 4) return false;
    const tabToApiIndex: Record<number, number> = { 0: 4, 1: 5, 2: 6 };
    const apiIndex = tabToApiIndex[currentTab];
    if (apiIndex === undefined) return false;

    const validationMap: Record<
      number,
      () => { isValid: boolean; errors: Record<string, string> }
    > = {
      0: () => validateMilestones(milestones),
      1: () => validateTasks(tasks),
      2: () => validateDocuments(documents),
    };
    const validation = validationMap[currentTab]?.();
    if (validation && !validation.isValid) {
      showErrorAlert(
        "Validation Error",
        getFirstValidationMessage(validation.errors),
      );
      return false;
    }

    const payload =
      currentTab === 0
        ? { milestones }
        : currentTab === 1
          ? { tasks }
          : { documents };
    const response = await saveTab(apiIndex, id, payload);
    if (response) {
      setSavedTabs((prev) => new Set([...prev, currentTab]));
      return true;
    }
    return false;
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const saved = await saveCurrentTab();
      if (saved) handleSuccessResponse("Project Execution", "saved", null);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteStockIssue = async (stockId: number | string) => {
    const confirm = await showConfirmDialog(
      "Delete Stock Issue?",
      "This will restore stock quantity and remove the expense entry.",
    );
    if (!confirm.isConfirmed) return;
    try {
      await deleteStockOut(stockId);
      await Promise.all([
        getItems(),
        fetchProjectStock(selectedProject!.project_id!),
      ]);
      handleSuccessResponse("Stock Issue", "deleted", null);
    } catch (error) {
      handleErrorResponse("Stock Issue", "delete", error);
    }
  };

  const handleIssueStock = async () => {
    if (!id) return;
    const validation = validateStockIssue(stockIssue);
    if (!validation.isValid) {
      showErrorAlert(
        "Validation Error",
        getFirstValidationMessage(validation.errors),
      );
      return;
    }
    if (!stockIssue.item_id || !stockIssue.qty) {
      showErrorAlert(
        "Validation Error",
        "Stock item and quantity are required",
      );
      return;
    }
    if (!stockIssue.unit_cost || numberValue(stockIssue.unit_cost) <= 0) {
      showErrorAlert(
        "Validation Error",
        "Unit cost is required to record the expense",
      );
      return;
    }
    const item = items.find((s) => String(s.id) === String(stockIssue.item_id));
    if (item && numberValue(stockIssue.qty) > numberValue(item.current_stock)) {
      showErrorAlert(
        "Validation Error",
        `Only ${item.current_stock} ${item.unit} available in stock`,
      );
      return;
    }
    setIsSaving(true);
    try {
      const issuedId = await addStockOut({
        item_id: stockIssue.item_id,
        qty: stockIssue.qty || 0,
        purpose: "Other",
        issue_date: stockIssue.issue_date || today(),
        issued_by: stockIssue.issued_by,
        remarks: stockIssue.remarks,
        project_id: selectedProject?.project_id || String(id),
        budget_id: stockIssue.budget_id,
        unit_cost: stockIssue.unit_cost,
      });
      if (issuedId) {
        setStockIssue({ issue_date: today(), purpose: "Project Issue" });
        await Promise.all([
          getItems(),
          fetchProjectStock(selectedProject!.project_id!),
        ]);
        handleSuccessResponse("Stock", "issued", null);
      }
    } catch (error) {
      handleErrorResponse("Stock Issue", "save", error);
    } finally {
      setIsSaving(false);
    }
  };

  const budgetOptions = (selectedProject?.budgets || []).map((b) => ({
    label: `${b.budget_category || "Budget line"} - ${formatCurrency(b.allocated_amount)}`,
    value: String(b.budget_id || b.id || ""),
  }));

  const stockOptions = items
    .filter(
      (item) => item.status !== "I" && numberValue(item.current_stock) > 0 && !item.asset_item_id,
    )
    .map((item) => ({
      label: `${item.name} — Stock: ${item.current_stock} ${item.unit}`,
      value: String(item.id || ""),
    }));

  return {
    selectedProject,
    loading,
    items,
    currentTab,
    setCurrentTab,
    milestones,
    setMilestones,
    tasks,
    setTasks,
    documents,
    setDocuments,
    projectStockOut,
    stockIssue,
    setStockIssue,
    savedTabs,
    isSaving,
    handleSave,
    handleIssueStock,
    handleDeleteStockIssue,
    budgetOptions,
    stockOptions,
  };
};
