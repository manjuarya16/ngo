import { create } from "zustand";
import { API } from "@/config";
import { handleErrorResponse } from "@/utils/swalAlert";
import type {
  ProjectDropdowns,
  ProjectExpense,
  ProjectManagementStore,
  GenerateReportPayload,
  ProjectFundsData,
  ProjectInventoryData,
} from "@/interface/projectManagementInterface";

const emptyDropdowns: ProjectDropdowns = {
  volunteers: [],
  managers: [],
  beneficiaries: [],
  programs: [],
  inventory_items: [],
  donations: [],
  donors: [],
  types: [],
  categories: [],
  budget_categories: [],
};

export const useProjectManagementStore = create<ProjectManagementStore>(
  (set) => ({
    projects: [],
    selectedProject: null,
    dropdowns: emptyDropdowns,
    reports: {},
    loading: false,
    dropdownsLoading: false,
    error: null,
    projectFunds: null,
    projectInventory: null,

    getAllProjects: async () => {
      try {
        set({ loading: true, error: null });
        const response = await API.get("/project-management");
        set({ projects: response.data.data || [] });
      } catch (error) {
        set({ error: (error as any).message });
        handleErrorResponse("Project", "fetch", error);
      } finally {
        set({ loading: false });
      }
    },

    getProjectById: async (id) => {
      try {
        set({ loading: true, error: null });
        const response = await API.get(`/project-management/${id}`);
        const project = response.data.data || null;
        set({ selectedProject: project });
        return project;
      } catch (error) {
        set({ error: (error as any).message });
        handleErrorResponse("Project", "fetch", error);
        return null;
      } finally {
        set({ loading: false });
      }
    },

    fetchProjectsPaginated: async (
      page,
      limit,
      search = "",
      status = "All",
    ) => {
      try {
        set({ loading: true, error: null });
        const params = {
          page,
          limit,
          search: search || undefined,
          status: status || undefined,
        };
        const response = await API.get("/project-management/paginated", {
          params,
        });
        set({
          projectsPaginated: response.data.data || [],
          projectsTotal: response.data.total || 0,
          projectsSummary: response.data.summary || {
            total: 0,
            active: 0,
            completed: 0,
            totalBudget: 0,
          },
        });
      } catch (error) {
        set({ error: (error as any).message });
        handleErrorResponse("Projects", "fetch", error);
      } finally {
        set({ loading: false });
      }
    },

    deleteProject: async (id) => {
      try {
        set({ loading: true, error: null });
        const response = await API.delete(`/project-management/delete/${id}`);
        if (!response.data?.success) {
          throw new Error(response.data?.message || "Failed to delete project");
        }
        return true;
      } catch (error) {
        set({ error: (error as any).message });
        throw error;
      } finally {
        set({ loading: false });
      }
    },

    saveTab: async (tabIndex, projectId, data) => {
      try {
        set({ loading: true, error: null });
        const response = await API.post("/project-management/save-tab", {
          tabIndex,
          projectId,
          data,
        });
        return response.data.data as {
          projectId: number | string | null;
          validationErrors?: Record<string, string>;
        };
      } catch (error: any) {
        set({ error: error.message });
        const serverErrors = error?.response?.data?.errors;
        if (serverErrors && typeof serverErrors === "object") {
          return {
            projectId: null,
            validationErrors: serverErrors as Record<string, string>,
          };
        }
        handleErrorResponse("Project Tab", "save", error);
        return null;
      } finally {
        set({ loading: false });
      }
    },

    fetchAllDropdowns: async () => {
      try {
        set({ dropdownsLoading: true });
        const response = await API.get("/project-management/dropdowns/all");
        const data = response.data.data || {};
        set({
          dropdowns: {
            ...emptyDropdowns,
            types: data.types || [],
            categories: data.categories || [],
            budget_categories: data.budget_categories || [],
            volunteers: data.volunteers || [],
            managers: data.managers || [],
            donors: data.donors || [],
            beneficiaries: data.beneficiaries || [],
            programs: data.programs || [],
            inventory_items: data.inventory_items || [],
            donations: data.donations || [],
          },
          dropdownsLoading: false,
        });
      } catch (error) {
        set({ dropdownsLoading: false });
        handleErrorResponse("Project Dropdowns", "fetch", error);
      }
    },

    fetchReports: async (id) => {
      try {
        const response = await API.get(`/project-management/reports/${id}`);
        set({ reports: response.data.data || {} });
      } catch (error) {
        handleErrorResponse("Project Reports", "fetch", error);
      } finally {
        set({ loading: false });
      }
    },

    fetchProjectFunds: async () => {
      try {
        set({ loading: true, error: null });
        const response = await API.get("/project-management/funds");
        const data = (response.data.data || null) as ProjectFundsData | null;
        set({ projectFunds: data });
        return data;
      } catch (error) {
        set({ error: (error as any).message });
        handleErrorResponse("Project Funds", "fetch", error);
        return null;
      } finally {
        set({ loading: false });
      }
    },

    fetchProjectInventory: async (projectId) => {
      try {
        set({ loading: true, error: null });
        const response = await API.get("/project-management/project-inventory", {
          params: projectId ? { projectId } : {},
        });
        const data = (response.data.data || null) as ProjectInventoryData | null;
        set({ projectInventory: data });
        return data;
      } catch (error) {
        set({ error: (error as any).message });
        handleErrorResponse("Project Inventory", "fetch", error);
        return null;
      } finally {
        set({ loading: false });
      }
    },

    projectsPaginated: [],
    projectsTotal: 0,
    projectsSummary: {
      total: 0,
      active: 0,
      completed: 0,
      totalBudget: 0,
    },
    resetSelectedProject: () => set({ selectedProject: null, reports: {} }),

    addExpense: async (data) => {
      try {
        set({ loading: true, error: null });
        const response = await API.post(
          "/project-management/expenses/add",
          data,
        );
        return response.data.data || null;
      } catch (error) {
        set({ error: (error as any).message });
        handleErrorResponse("Project Expense", "add", error);
        return null;
      } finally {
        set({ loading: false });
      }
    },

    getExpenses: async (projectId) => {
      try {
        set({ loading: true, error: null });
        const response = await API.get(
          `/project-management/expenses/${projectId}`,
        );
        return response.data.data || [];
      } catch (error) {
        set({ error: (error as any).message });
        handleErrorResponse("Project Expenses", "fetch", error);
        return [];
      } finally {
        set({ loading: false });
      }
    },

    getProjectStockOut: async (projectId) => {
      try {
        set({ loading: true, error: null });
        const response = await API.get(
          `/project-management/stock-out/${projectId}`,
        );
        return response.data.data || [];
      } catch (error) {
        set({ error: (error as any).message });
        handleErrorResponse("Project Stock Out", "fetch", error);
        return [];
      } finally {
        set({ loading: false });
      }
    },

    getProjectAssetOut: async (projectId) => {
      try {
        const response = await API.get(
          `/project-management/asset-out/${projectId}`,
        );
        return response.data.data || [];
      } catch (error) {
        handleErrorResponse("Project Asset Out", "fetch", error);
        return [];
      }
    },

    issueProjectAsset: async (data) => {
      try {
        const response = await API.post(
          "/project-management/issue-asset",
          data,
        );
        if (!response.data.success) {
          throw new Error(response.data.message || "Failed to issue asset");
        }
        return response.data.data || { id: null };
      } catch (error) {
        handleErrorResponse("Project Asset", "issue", error);
        return null;
      }
    },

    deleteProjectAssetOut: async (id) => {
      try {
        const response = await API.delete(
          `/project-management/asset-out/${id}`,
        );
        if (!response.data.success) {
          throw new Error(
            response.data.message || "Failed to delete asset issue",
          );
        }
        return true;
      } catch (error) {
        handleErrorResponse("Project Asset", "delete", error);
        return false;
      }
    },

    updateProjectAssetOut: async (id, data) => {
      try {
        const response = await API.put(`/project-management/asset-out/${id}`, {
          id,
          ...data,
        });
        if (!response.data.success) {
          throw new Error(
            response.data.message || "Failed to update asset issue",
          );
        }
        return true;
      } catch (error) {
        handleErrorResponse("Project Asset", "update", error);
        return false;
      }
    },

    generateReport: async (payload) => {
      try {
        set({ loading: true, error: null });
        const response = await API.post(
          "/project-management/generate-report",
          payload,
        );
        return response.data.data || null;
      } catch (error) {
        set({ error: (error as any).message });
        handleErrorResponse("Report", "generate", error);
        return null;
      } finally {
        set({ loading: false });
      }
    },
  }),
);
