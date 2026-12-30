import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useProjectManagementStore } from "@/store/projectManagementStore";
import { numberValue } from "../../Projects/components/shared/ProjectFormComponents";
import type { StockOut } from "@/interface/stockInterface";

export const useExecutionViewHandlers = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { selectedProject, loading, getProjectById, getProjectStockOut } =
    useProjectManagementStore();
  const [currentTab, setCurrentTab] = useState(0);
  const [stockOut, setStockOut] = useState<StockOut[]>([]);

  useEffect(() => {
    if (id) getProjectById(id);
    else navigate("/apps/project-execution");
  }, [id]);

  useEffect(() => {
    if (selectedProject?.project_id) {
      getProjectStockOut(selectedProject.project_id).then(setStockOut);
    }
  }, [selectedProject?.project_id]);

  const project = selectedProject;
  const pid = project?.id || project?.project_id;
  const milestones = project?.milestones || [];
  const tasks = project?.tasks || [];
  const documents = (project?.documents || []).filter((d) => !d.is_deleted);
  const team = project?.team || [];
  const budgets = project?.budgets || [];

  const completedMilestones = milestones.filter(
    (m) => m.status === "completed",
  ).length;
  const milestonePct =
    milestones.length > 0
      ? Math.round((completedMilestones / milestones.length) * 100)
      : 0;
  const completedTasks = tasks.filter((t) => t.status === "completed").length;
  const taskPct =
    tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0;
  const totalBudget = budgets.reduce(
    (s, b) => s + numberValue(b.allocated_amount),
    0,
  );
  const totalUtilized = budgets.reduce(
    (s, b) => s + numberValue(b.utilized_amount),
    0,
  );
  const budgetPct =
    totalBudget > 0 ? Math.round((totalUtilized / totalBudget) * 100) : 0;
  const totalStockValue = stockOut.reduce(
    (s, so) => s + numberValue(so.qty) * numberValue(so.unit_cost),
    0,
  );

  const tabCounts: Record<number, number> = {
    1: milestones.length,
    2: tasks.length,
    3: documents.length,
    4: stockOut.length,
  };

  return {
    loading,
    selectedProject,
    project,
    pid,
    currentTab,
    setCurrentTab,
    milestones,
    tasks,
    documents,
    team,
    budgets,
    stockOut,
    milestonePct,
    completedMilestones,
    taskPct,
    completedTasks,
    budgetPct,
    totalUtilized,
    totalStockValue,
    tabCounts,
  };
};
