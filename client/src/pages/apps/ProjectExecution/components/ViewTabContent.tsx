import type { ViewTabContentProps } from "@/interface/projectManagementInterface";
import ViewOverviewTab from "./ViewOverviewTab";
import ViewMilestonesTab from "./ViewMilestonesTab";
import ViewTasksTab from "./ViewTasksTab";
import ViewDocumentsTab from "./ViewDocumentsTab";
import ViewStockUsedTab from "./ViewStockUsedTab";

const ViewTabContent = ({
  currentTab,
  budgets,
  milestones,
  tasks,
  documents,
  stockOut,
  totalStockValue,
}: ViewTabContentProps) => (
  <div className="p-6">
    {currentTab === 0 && (
      <ViewOverviewTab
        budgets={budgets}
        milestones={milestones}
        tasks={tasks}
        documents={documents}
        stockOut={stockOut}
      />
    )}
    {currentTab === 1 && <ViewMilestonesTab milestones={milestones} />}
    {currentTab === 2 && <ViewTasksTab tasks={tasks} />}
    {currentTab === 3 && <ViewDocumentsTab documents={documents} />}
    {currentTab === 4 && (
      <ViewStockUsedTab stockOut={stockOut} totalStockValue={totalStockValue} />
    )}
  </div>
);

export default ViewTabContent;
