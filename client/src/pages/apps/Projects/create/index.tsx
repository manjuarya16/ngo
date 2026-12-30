import { PageBreadcrumb, Preloader } from "../../../../components";
import ProjectDetailsTab from "../components/tabs/ProjectDetailsTab";
import ProjectTeamTab from "../components/tabs/ProjectTeamTab";
import ProjectBudgetTab from "../components/tabs/ProjectBudgetTab";
import MilestonesTab from "../components/tabs/MilestonesTab";
import ProgramsTab from "../components/tabs/ProgramsTab";
import BeneficiaryTab from "../components/tabs/BeneficiaryTab";
import DocumentsTab from "../components/execution/DocumentsTab_Fixed";
import IssueStockTab from "../components/tabs/IssueStockTab";
import ReportsTab from "../components/execution/ReportsTab";
import { today } from "../components/shared/ProjectFormComponents";
import {
  useProjectCreateHandlers,
  CREATE_TABS,
} from "../hooks/useProjectCreateHandlers";

const ProjectsCreate = () => {
  const {
    projectIdParam,
    isLoadingProject,
    dropdowns,
    currentTab,
    setCurrentTab,
    details,
    setDetails,
    projectId,
    projectUuid,
    team,
    setTeam,
    budgets,
    expenses,
    setExpenses,
    milestones,
    setMilestones,
    programs,
    setPrograms,
    beneficiaries,
    setBeneficiaries,
    documents,
    setDocuments,
    reports,
    savedTabs,
    isSavingTab,
    handleSave,
    handleNext,
    handlePrevious,
    handleFinish,
    states,
    cities,
    handleStateChange,
    tabErrors,
    clearTabErrors,
  } = useProjectCreateHandlers();

  if (isLoadingProject) {
    return (
      <div className="flex justify-center items-center h-screen">
        <Preloader />
      </div>
    );
  }

  const projectForReports = {
    ...details,
    team,
    budgets,
    expenses,
    milestones,
    documents,
    reports,
  } as any;

  return (
    <>
      <PageBreadcrumb
        title={projectIdParam ? "Edit Project" : "Create Project"}
        name={projectIdParam ? "Edit Project" : "Create Project"}
        breadCrumbItems={[
          "Apps",
          "Projects",
          projectIdParam ? "Edit" : "Create",
        ]}
      />

      <div className="mt-6">
        <div className="card p-6">
          <div className="flex justify-between items-center mb-6">
            <p className="card-title">
              {projectIdParam ? "Edit Project" : "Create Project"}
            </p>
            <div className="inline-flex items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-700 w-9 h-9">
              <i className="mgc_projector_line" />
            </div>
          </div>

          <div className="flex flex-wrap border-b overflow-x-auto">
            {CREATE_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setCurrentTab(tab.id);
                  clearTabErrors();
                }}
                className={`flex items-center gap-2 px-4 py-3 font-medium transition relative whitespace-nowrap ${
                  currentTab === tab.id
                    ? "text-primary border-b-2 border-primary"
                    : "text-gray-600 hover:text-primary"
                }`}
              >
                <i className={`${tab.icon} text-lg`} />
                {tab.label}
                {savedTabs.has(tab.id) && (
                  <span className="absolute top-1 right-1">
                    <i className="mgc_check_circle_line text-green-600 text-xs" />
                  </span>
                )}
              </button>
            ))}
          </div>

          <div className="p-4">
            {currentTab === 0 && (
              <ProjectDetailsTab
                data={details}
                types={dropdowns.types}
                categories={dropdowns.categories}
                volunteers={dropdowns.volunteers}
                managers={dropdowns.managers}
                states={states}
                cities={cities}
                onStateChange={handleStateChange}
                errors={tabErrors}
                onUpdate={(patch) =>
                  setDetails((prev) => ({ ...prev, ...patch }))
                }
              />
            )}

            {currentTab === 1 && (
              <ProjectTeamTab
                members={team}
                volunteers={dropdowns.volunteers}
                errors={tabErrors}
                onAddMember={(data) => setTeam((prev) => [...prev, data])}
                onUpdateMember={(index, data) =>
                  setTeam((prev) =>
                    prev.map((item, i) => (i === index ? data : item)),
                  )
                }
                onDeleteMember={(index) =>
                  setTeam((prev) => prev.filter((_, i) => i !== index))
                }
              />
            )}

            {currentTab === 2 && (
              <ProjectBudgetTab
                expenses={expenses}
                expenseCategories={dropdowns.budget_categories || []}
                errors={tabErrors}
                onAddExpense={(data) => setExpenses((prev) => [...prev, data])}
                onUpdateExpense={(index, data) =>
                  setExpenses((prev) =>
                    prev.map((item, i) => (i === index ? data : item)),
                  )
                }
                onDeleteExpense={(index) =>
                  setExpenses((prev) => prev.filter((_, i) => i !== index))
                }
              />
            )}

            {currentTab === 3 && (
              <MilestonesTab
                milestones={milestones}
                users={dropdowns.volunteers}
                errors={tabErrors}
                onAdd={(data) => setMilestones((prev) => [...prev, data])}
                onUpdate={(index, data) =>
                  setMilestones((prev) =>
                    prev.map((item, i) => (i === index ? data : item)),
                  )
                }
                onDelete={(index) =>
                  setMilestones((prev) => prev.filter((_, i) => i !== index))
                }
              />
            )}

            {currentTab === 4 && (
              <ProgramsTab
                programs={programs}
                volunteers={dropdowns.volunteers}
                onAddProgram={(data) => setPrograms((prev) => [...prev, data])}
                onUpdateProgram={(index, data) =>
                  setPrograms((prev) =>
                    prev.map((item, i) => (i === index ? data : item)),
                  )
                }
                onDeleteProgram={(index) =>
                  setPrograms((prev) => prev.filter((_, i) => i !== index))
                }
              />
            )}

            {currentTab === 5 && (
              <BeneficiaryTab
                beneficiaries={beneficiaries}
                beneficiaryOptions={dropdowns.beneficiaries || []}
                volunteers={dropdowns.volunteers}
                programs={programs}
                onAdd={(initialData) =>
                  setBeneficiaries((prev) => [
                    ...prev,
                    initialData || {
                      enrollment_date: today(),
                      status: "active",
                    },
                  ])
                }
                onUpdate={(index, data) =>
                  setBeneficiaries((prev) =>
                    prev.map((item, i) => (i === index ? data : item)),
                  )
                }
                onDelete={(index) =>
                  setBeneficiaries((prev) => prev.filter((_, i) => i !== index))
                }
              />
            )}

            {currentTab === 6 && (
              <DocumentsTab
                documents={documents}
                onAdd={(data) => setDocuments((prev) => [...prev, data])}
                onUpdate={(index, data) =>
                  setDocuments((prev) =>
                    prev.map((item, i) => (i === index ? data : item)),
                  )
                }
                onDelete={(index) =>
                  setDocuments((prev) =>
                    prev.map((item, i) =>
                      i === index ? { ...item, is_deleted: true } : item,
                    ),
                  )
                }
              />
            )}

            {currentTab === 7 && (
              <IssueStockTab projectId={projectId} projectUuid={projectUuid} />
            )}

            {currentTab === 8 && <ReportsTab project={projectForReports} />}

            <div className="flex justify-between mt-8">
              <button
                type="button"
                onClick={handlePrevious}
                disabled={currentTab === 0}
                className="inline-flex items-center rounded-md border border-transparent bg-gray-400 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-gray-500 disabled:opacity-50 flex gap-2"
              >
                <i className="mgc_arrow_left_line me-2" /> Previous
              </button>
              {currentTab === CREATE_TABS.length - 1 ? (
                <button
                  type="button"
                  onClick={handleFinish}
                  disabled={isSavingTab}
                  className="inline-flex items-center rounded-md border border-transparent bg-green-500 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-green-600 disabled:opacity-50 flex gap-2"
                >
                  <i className="mgc_check_line me-2" />
                  {isSavingTab ? "Finishing..." : "Finish"}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleNext}
                  disabled={isSavingTab}
                  className="inline-flex items-center rounded-md border border-transparent bg-green-500 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-green-600 disabled:opacity-50 flex gap-2"
                >
                  {isSavingTab ? "Saving..." : "Save & Next"}
                  <i className="mgc_arrow_right_line ms-2" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default ProjectsCreate;
