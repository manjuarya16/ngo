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

      <div className="space-y-6 mt-6 pb-10">
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200/80 dark:border-gray-700 shadow-sm overflow-hidden">
          {/* Header Bar */}
          <div className="p-6 border-b border-gray-100 dark:border-gray-700 flex justify-between items-center bg-gray-50/30 dark:bg-gray-900/20">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                <i className="mgc_projector_line text-xl" />
              </div>
              <div>
                <h5 className="text-base font-bold text-gray-800 dark:text-gray-100">
                  {projectIdParam ? "Edit Project Workspace" : "Create New Project"}
                </h5>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Configure project scope, budget, milestones, teams, and deliverables
                </p>
              </div>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex flex-wrap border-b border-gray-200/80 dark:border-gray-700 px-6 pt-3 bg-gray-50/50 dark:bg-gray-900/30 gap-1 overflow-x-auto">
            {CREATE_TABS.map((tab) => {
              const isCurrent = currentTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setCurrentTab(tab.id);
                    clearTabErrors();
                  }}
                  className={`flex items-center gap-2 px-4 py-3 text-xs sm:text-sm font-semibold border-b-2 transition-all rounded-t-xl relative whitespace-nowrap ${
                    isCurrent
                      ? "border-primary text-primary bg-white dark:bg-gray-800 shadow-2xs -mb-px"
                      : "border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
                  }`}
                >
                  <i className={`${tab.icon} text-base`} />
                  <span>{tab.label}</span>
                  {savedTabs.has(tab.id) && (
                    <i className="mgc_check_circle_fill text-green-500 text-xs ml-0.5" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="p-6">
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

            {/* Action Buttons Bar */}
            <div className="flex items-center justify-between mt-8 pt-5 border-t border-gray-100 dark:border-gray-700">
              <button
                type="button"
                onClick={handlePrevious}
                disabled={currentTab === 0}
                className="px-5 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 text-sm font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 transition shadow-2xs disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5"
              >
                <i className="mgc_arrow_left_line text-base" />
                <span>Previous</span>
              </button>

              <div className="flex items-center gap-3">
                {currentTab === CREATE_TABS.length - 1 ? (
                  <button
                    type="button"
                    onClick={handleFinish}
                    disabled={isSavingTab}
                    className="px-8 py-2.5 rounded-xl text-sm font-semibold text-white bg-primary hover:bg-primary/90 transition shadow-sm disabled:opacity-60 flex items-center gap-2"
                  >
                    {isSavingTab && (
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                    )}
                    <i className="mgc_check_line text-base" />
                    <span>Finish</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleNext}
                    disabled={isSavingTab}
                    className="px-8 py-2.5 rounded-xl text-sm font-semibold text-white bg-primary hover:bg-primary/90 transition shadow-sm disabled:opacity-60 flex items-center gap-2"
                  >
                    {isSavingTab && (
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                    )}
                    <span>Save & Next</span>
                    <i className="mgc_arrow_right_line text-base" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default ProjectsCreate;
