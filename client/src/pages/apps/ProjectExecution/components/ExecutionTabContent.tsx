import type { ExecutionTabContentProps } from "@/interface/projectManagementInterface";
import { today } from "../../Projects/components/shared/ProjectFormComponents";
import MilestonesTab from "../../Projects/components/execution/MilestonesTab";
import TasksTab from "../../Projects/components/execution/TasksTab";
import DocumentsTab from "../../Projects/components/execution/DocumentsTab";
import ReportsTab from "../../Projects/components/execution/ReportsTab";
import IssueStockTab from "./IssueStockTab";

const ExecutionTabContent = ({
  currentTab,
  project,
  milestones,
  tasks,
  documents,
  stockIssue,
  stockOptions,
  budgetOptions,
  projectStockOut,
  selectedStockItem,
  isSaving,
  onSetMilestones,
  onSetTasks,
  onSetDocuments,
  onChangeStockIssue,
  onIssueStock,
  onDeleteStockIssue,
  onSave,
}: ExecutionTabContentProps) => (
  <div className="pt-6">
    {currentTab === 0 && (
      <MilestonesTab
        milestones={milestones}
        users={[]}
        onAdd={() =>
          onSetMilestones([
            ...milestones,
            { sequence_no: milestones.length + 1, status: "pending" },
          ])
        }
        onUpdate={(i, data) =>
          onSetMilestones(
            milestones.map((item, idx) => (idx === i ? data : item)),
          )
        }
        onDelete={(i) =>
          onSetMilestones(milestones.filter((_, idx) => idx !== i))
        }
      />
    )}
    {currentTab === 1 && (
      <TasksTab
        tasks={tasks}
        team={project.team || []}
        onAdd={() =>
          onSetTasks([
            ...tasks,
            { status: "todo", priority: "medium", due_date: today() },
          ])
        }
        onUpdate={(i, data) =>
          onSetTasks(tasks.map((item, idx) => (idx === i ? data : item)))
        }
        onDelete={(i) => onSetTasks(tasks.filter((_, idx) => idx !== i))}
      />
    )}
    {currentTab === 2 && (
      <DocumentsTab
        documents={documents}
        onAdd={() =>
          onSetDocuments([
            ...documents,
            { is_deleted: false, uploaded_at: new Date().toISOString() },
          ])
        }
        onUpdate={(i, data) =>
          onSetDocuments(
            documents.map((item, idx) => (idx === i ? data : item)),
          )
        }
        onDelete={(i) =>
          onSetDocuments(
            documents.map((item, idx) =>
              idx === i ? { ...item, is_deleted: true } : item,
            ),
          )
        }
      />
    )}
    {currentTab === 3 && (
      <IssueStockTab
        stockIssue={stockIssue}
        stockOptions={stockOptions}
        budgetOptions={budgetOptions}
        projectStockOut={projectStockOut}
        selectedStockItem={selectedStockItem}
        isSaving={isSaving}
        onChangeStockIssue={onChangeStockIssue}
        onIssueStock={onIssueStock}
        onDeleteStockIssue={onDeleteStockIssue}
      />
    )}
    {currentTab === 4 && <ReportsTab project={project} />}

    {currentTab < 3 && (
      <div className="flex justify-end mt-6">
        <button
          type="button"
          onClick={onSave}
          disabled={isSaving}
          className="inline-flex items-center rounded-md border border-transparent bg-green-500 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-green-600 disabled:opacity-50 flex gap-2"
        >
          <i className="mgc_check_line me-2" />
          {isSaving ? "Saving..." : "Save"}
        </button>
      </div>
    )}
  </div>
);

export default ExecutionTabContent;
