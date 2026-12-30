import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useProjectManagementStore } from "@/store/projectManagementStore";
import type {
  ProjectBudget,
  ProjectBeneficiaryLink,
  ProjectDetails,
  ProjectDocument,
  ProjectExpense,
  ProjectManagement,
  ProjectMilestone,
  ProjectTeamMember,
  ProjectProgram,
  LocationOption,
} from "@/interface/projectManagementInterface";
import {
  handleSuccessResponse,
  showErrorAlert,
  handleErrorResponse,
} from "@/utils/swalAlert";
import { today } from "../components/shared/ProjectFormComponents";
import commonAPI from "@/helpers/api/common";
import { validateProjectDetailsForm } from "@/schemas/projectSchema";

const generateProjectCode = () => `PRJ-${Date.now().toString().slice(-6)}`;

export const emptyDetails: ProjectDetails = {
  project_name: "",
  project_code: generateProjectCode(),
  project_status: "draft",
  start_date: "",
  end_date: "",
  budget: "",
};

export const CREATE_TABS = [
  { id: 0, label: "Project Details", icon: "mgc_file_info_line" },
  { id: 1, label: "Teams & Resources", icon: "mgc_group_line" },
  { id: 2, label: "Expense", icon: "mgc_wallet_4_line" },
  { id: 3, label: "Tasks", icon: "mgc_flag_4_line" },
  { id: 4, label: "Programs", icon: "mgc_list_check_3_line" },
  { id: 5, label: "Beneficiary Linkage", icon: "mgc_heart_line" },
  { id: 6, label: "Documents", icon: "mgc_paperclip_line" },
  { id: 7, label: "Issue Stock", icon: "mgc_box_3_line" },
  { id: 8, label: "Reports", icon: "mgc_chart_line" },
];

export const useProjectCreateHandlers = () => {
  const navigate = useNavigate();
  const { id: projectIdParam } = useParams();
  const {
    selectedProject,
    dropdowns,
    loading,
    getProjectById,
    saveTab,
    fetchAllDropdowns,
    resetSelectedProject,
  } = useProjectManagementStore();

  const [currentTab, setCurrentTab] = useState(0);
  const [projectId, setProjectId] = useState<number | string | null>(
    projectIdParam || null,
  );
  const [projectUuid, setProjectUuid] = useState<string | null>(null);
  const [details, setDetails] = useState<ProjectDetails>(emptyDetails);
  const [team, setTeam] = useState<ProjectTeamMember[]>([]);
  const [budgets, setBudgets] = useState<ProjectBudget[]>([]);
  const [expenses, setExpenses] = useState<ProjectExpense[]>([]);
  const [milestones, setMilestones] = useState<ProjectMilestone[]>([]);
  const [programs, setPrograms] = useState<ProjectProgram[]>([]);
  const [beneficiaries, setBeneficiaries] = useState<ProjectBeneficiaryLink[]>(
    [],
  );
  const [documents, setDocuments] = useState<ProjectDocument[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [savedTabs, setSavedTabs] = useState<Set<number>>(new Set());
  const [isSavingTab, setIsSavingTab] = useState(false);
  const [isLoadingProject, setIsLoadingProject] = useState(false);
  const [states, setStates] = useState<LocationOption[]>([]);
  const [cities, setCities] = useState<LocationOption[]>([]);
  const [tabErrors, setTabErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    // Run both in parallel to avoid sequential round-trips to Azure PostgreSQL
    Promise.all([
      fetchAllDropdowns(),
      commonAPI
        .getStates()
        .then((res) => {
          const raw = res?.data?.data || [];
          const deduped = Array.from(
            new Map(
              raw.map((stateItem: any) => [
                stateItem.name?.toString().trim().toLowerCase(),
                stateItem,
              ]),
            ).values(),
          ) as LocationOption[];
          setStates(deduped);
        })
        .catch((statesError) => {
          handleErrorResponse("States", "fetch", statesError);
        }),
    ]);
  }, []);

  useEffect(() => {
    if (!projectIdParam) {
      resetSelectedProject();
      return;
    }
    setIsLoadingProject(true);
    getProjectById(projectIdParam).finally(() => setIsLoadingProject(false));
  }, [projectIdParam]);

  useEffect(() => {
    if (!selectedProject || !projectIdParam) return;
    hydrateProject(selectedProject);
  }, [selectedProject, projectIdParam]);

  useEffect(() => {
    if (states.length > 0 && details.state && (details.state_id === undefined || details.state_id === null)) {
      const matched = states.find(
        (s) => s.name?.toString().trim().toLowerCase() === details.state?.toString().trim().toLowerCase()
      );
      if (matched) {
        const stateIdNum = Number(matched.id);
        setDetails((prev) => ({ ...prev, state_id: stateIdNum }));
        commonAPI.getCitiesByState(stateIdNum).then((res) => {
          const raw = res?.data?.data || [];
          const filtered = raw.filter(
            (cityItem: any) => (cityItem.name || "").toString().trim() !== "",
          );
          setCities(filtered);
          if (details.district && (details.city_id === undefined || details.city_id === null)) {
            const matchedCity = filtered.find(
              (c: any) => c.name?.toString().trim().toLowerCase() === details.district?.toString().trim().toLowerCase()
            );
            if (matchedCity) {
              setDetails((prev) => ({ ...prev, city_id: Number(matchedCity.id) }));
            }
          }
        }).catch(() => {});
      }
    }
  }, [states, details.state, details.district, details.state_id, details.city_id]);

  const hydrateProject = (project: ProjectManagement) => {
    setProjectId(project.id || project.project_id || projectIdParam || null);
    setProjectUuid((project.project_id as string) || null);
    const resolvedStateId = project.state_id != null ? Number(project.state_id) : undefined;
    const resolvedCityId = project.city_id != null ? Number(project.city_id) : undefined;
    const resolvedAddressId = project.address_id != null ? Number(project.address_id) : undefined;

    const hydratedDetails: ProjectDetails = {
      id: project.id,
      project_id: project.project_id,
      project_master_id: project.project_master_id,
      project_name: project.project_name || "",
      project_code: project.project_code || "",
      project_type_id: project.project_type_id || project.project_master_id,
      project_category_id: project.project_category_id,
      description: project.description || "",
      location: project.location || "",
      district: project.district || "",
      state: project.state || "",
      state_id: resolvedStateId,
      city_id: resolvedCityId,
      address_id: resolvedAddressId,
      start_date: project.start_date ? String(project.start_date).slice(0, 10) : "",
      end_date: project.end_date ? String(project.end_date).slice(0, 10) : "",
      project_status: project.project_status || "draft",
      budget: project.budget !== undefined && project.budget !== null ? project.budget : "",
      project_manager_id: project.project_manager_id ? String(project.project_manager_id) : "",
      organization_id: project.organization_id ? String(project.organization_id) : undefined,
    };
    setDetails(hydratedDetails);

    if (resolvedStateId) {
      commonAPI
        .getCitiesByState(resolvedStateId)
        .then((res) => {
          const raw = res?.data?.data || [];
          const filtered = raw.filter(
            (cityItem: any) => (cityItem.name || "").toString().trim() !== "",
          );
          setCities(filtered);
        })
        .catch((citiesError) => {
          handleErrorResponse("Cities", "fetch", citiesError);
        });
    }

    // Team: normalise so the volunteer_id field is always the numeric ID
    // that matches the dropdown value (works for both volunteers and users)
    const rawTeam = project.team || [];
    const hydratedTeam = rawTeam.map((member: any) => ({
      ...member,
      // dropdown sends numeric id; DB returns it in volunteer_id OR user_id
      volunteer_id:
        member.volunteer_id != null
          ? member.volunteer_id
          : member.user_id != null
            ? member.user_id
            : member.volunteer_id,
    }));
    setTeam(hydratedTeam);

    setBudgets(project.budgets || []);
    setExpenses(project.expenses || []);
    setMilestones(project.milestones || []);
    setPrograms((project as any).programs || []);

    // Beneficiaries: DB may return either key name
    const rawBeneficiaries =
      project.beneficiary_links || (project as any).beneficiaries || [];
    setBeneficiaries(rawBeneficiaries);

    setDocuments(project.documents || []);
    setReports((project as any).reports || []);
    setSavedTabs(new Set([0, 1, 2, 3, 4, 5, 6, 7, 8]));
  };

  const validateDetails = () => {
    const validation = validateProjectDetailsForm(details);
    if (validation.valid) {
      setTabErrors({});
      return true;
    }
    setTabErrors(validation.errors);
    const firstError = Object.values(validation.errors)[0];
    showErrorAlert(
      "Validation Error",
      firstError || "Please correct the highlighted fields",
    );
    return false;
  };

  const saveDetailsTab = async () => {
    if (!validateDetails()) return false;
    const response = await saveTab(1, projectId, details);
    if (response?.validationErrors) {
      setTabErrors(response.validationErrors);
      return false;
    }
    setTabErrors({});
    if (response?.projectId) {
      const newProjectId = response.projectId;
      setProjectId(newProjectId);
      setSavedTabs((prev) => new Set([...prev, 0]));
      try {
        const savedProject = await getProjectById(newProjectId);
        if (savedProject) {
          const projectUuidValue = savedProject.project_id ?? null;
          setProjectUuid(projectUuidValue);
          setDetails((prev) => ({
            ...prev,
            id: savedProject.id ?? newProjectId,
            project_id: projectUuidValue ?? prev.project_id,
          }));
        }
      } catch (fetchError) {
        handleErrorResponse("Project", "fetch", fetchError);
      }
      return newProjectId;
    }
    return false;
  };

  const ensureProjectSaved = async () => {
    if (projectId) return projectId;
    const savedId = await saveDetailsTab();
    if (!savedId) {
      showErrorAlert("Error", "Please save Project Details first");
      return null;
    }
    return savedId;
  };

  const saveTeamTab = async () => {
    const currentProjectId = await ensureProjectSaved();
    if (!currentProjectId) return false;
    const response = await saveTab(2, currentProjectId, { team });
    if (response?.validationErrors) {
      setTabErrors(response.validationErrors);
      return false;
    }
    setTabErrors({});
    if (response) {
      setSavedTabs((prev) => new Set([...prev, 1]));
      return true;
    }
    return false;
  };

  const saveBudgetTab = async () => {
    const currentProjectId = await ensureProjectSaved();
    if (!currentProjectId) return false;

    // Coerce amounts to numbers and exclude stock-issued rows from the payload
    // (stock-type rows have payment_mode === "Stock" and are managed separately)
    const normalizedExpenses = expenses
      .filter((e) => e.payment_mode !== "Stock")
      .map((e) => ({
        ...e,
        amount: e.amount !== undefined && e.amount !== "" ? Number(e.amount) : e.amount,
      }));

    const response = await saveTab(3, currentProjectId, { budgets, expenses: normalizedExpenses });
    if (response?.validationErrors) {
      setTabErrors(response.validationErrors);
      return false;
    }
    setTabErrors({});
    if (response) {
      setSavedTabs((prev) => new Set([...prev, 2]));
      return true;
    }
    return false;
  };

  const saveMilestonesTab = async () => {
    const currentProjectId = await ensureProjectSaved();
    if (!currentProjectId) return false;
    const response = await saveTab(4, currentProjectId, { milestones });
    if (response?.validationErrors) {
      setTabErrors(response.validationErrors);
      return false;
    }
    setTabErrors({});
    if (response) {
      setSavedTabs((prev) => new Set([...prev, 3]));
      return true;
    }
    return false;
  };

  const saveProgramsTab = async () => {
    const currentProjectId = await ensureProjectSaved();
    if (!currentProjectId) return false;
    const response = await saveTab(9, currentProjectId, { programs });
    if (response?.validationErrors) {
      setTabErrors(response.validationErrors);
      return false;
    }
    setTabErrors({});
    if (response) {
      setSavedTabs((prev) => new Set([...prev, 4]));
      return true;
    }
    return false;
  };

  const saveBeneficiaryTab = async () => {
    const currentProjectId = await ensureProjectSaved();
    if (!currentProjectId) return false;
    const response = await saveTab(5, currentProjectId, { beneficiaries });
    if (response?.validationErrors) {
      setTabErrors(response.validationErrors);
      return false;
    }
    setTabErrors({});
    if (response) {
      setSavedTabs((prev) => new Set([...prev, 5]));
      return true;
    }
    return false;
  };

  const saveDocumentsTab = async () => {
    const currentProjectId = await ensureProjectSaved();
    if (!currentProjectId) return false;
    const response = await saveTab(6, currentProjectId, { documents });
    if (response?.validationErrors) {
      setTabErrors(response.validationErrors);
      return false;
    }
    setTabErrors({});
    if (response) {
      setSavedTabs((prev) => new Set([...prev, 6]));
      return true;
    }
    return false;
  };

  const TAB_LABELS: Record<number, string> = {
    0: "Project Details",
    1: "Teams & Resources",
    2: "Expense",
    3: "Milestones",
    4: "Programs",
    5: "Beneficiary Linkage",
    6: "Documents",
    7: "Issue Stock",
    8: "Reports",
  };

  const saveCurrentTab = async () => {
    switch (currentTab) {
      case 0:
        return saveDetailsTab();
      case 1:
        return saveTeamTab();
      case 2:
        return saveBudgetTab();
      case 3:
        return saveMilestonesTab();
      case 4:
        return saveProgramsTab();
      case 5:
        return saveBeneficiaryTab();
      case 6:
        return saveDocumentsTab();
      case 7:
        return ensureProjectSaved();
      case 8:
        return ensureProjectSaved();
      default:
        return false;
    }
  };

  const showTabSaveSuccess = (tabIndex: number) => {
    const tabLabel = TAB_LABELS[tabIndex] || "Tab";
    handleSuccessResponse(tabLabel, "saved", null);
  };

  const handleSave = async () => {
    setIsSavingTab(true);
    try {
      const saved = await saveCurrentTab();
      if (saved) showTabSaveSuccess(currentTab);
    } finally {
      setIsSavingTab(false);
    }
  };

  const handleNext = async () => {
    setIsSavingTab(true);
    try {
      const saved = await saveCurrentTab();
      if (saved) {
        showTabSaveSuccess(currentTab);
        if (currentTab < CREATE_TABS.length - 1) setCurrentTab(currentTab + 1);
      }
    } finally {
      setIsSavingTab(false);
    }
  };

  const handlePrevious = () => {
    if (currentTab > 0) setCurrentTab(currentTab - 1);
  };

  const handleFinish = async () => {
    setIsSavingTab(true);
    try {
      const saved = await saveCurrentTab();
      if (!saved) return;
      if (currentTab !== CREATE_TABS.length - 1) {
        showTabSaveSuccess(currentTab);
      }
    } finally {
      setIsSavingTab(false);
    }
    navigate("/apps/projects");
  };

  const handleStateChange = (stateId: number | undefined) => {
    setCities([]);
    if (!stateId) return;
    commonAPI
      .getCitiesByState(stateId)
      .then((res) => {
        const raw = res?.data?.data || [];
        const filtered = raw.filter(
          (cityItem: any) => (cityItem.name || "").toString().trim() !== "",
        );
        setCities(filtered);
      })
      .catch((citiesError) => {
        handleErrorResponse("Cities", "fetch", citiesError);
      });
  };

  return {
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
    setBudgets,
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
    clearTabErrors: () => setTabErrors({}),
  };
};
