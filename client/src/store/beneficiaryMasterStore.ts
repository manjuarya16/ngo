import { create } from "zustand";
import {
  getBeneficiaryMasters,
  getBeneficiaryMasterById,
  createBeneficiaryMaster,
  createBeneficiaryCategoryType,
  updateBeneficiaryMaster,
  deleteBeneficiaryMaster,
  getBeneficiaryCategories,
  getBeneficiaryValues,
  type BeneficiaryMasterPayload,
  type BeneficiaryCategoryTypePayload,
} from "@/services/beneficiaryMasterService";
import { handleErrorResponse } from "@/utils/swalAlert";
import type {
  BeneficiaryMaster,
  BeneficiaryMasterStore,
} from "@/interface/beneficiaryMasterInterface";

export const useBeneficiaryMasterStore = create<BeneficiaryMasterStore>(
  (set) => ({
    masters: [],
    categories: [],
    items: [],
    selectedMaster: null,
    loading: false,
    error: null,

    getAllMasters: async () => {
      try {
        set({ loading: true, error: null });
        const response = await getBeneficiaryMasters();
        set({
          masters: response.data.data || [],
          loading: false,
        });
      } catch (error) {
        set({ error: (error as any).message, loading: false });
        handleErrorResponse("Beneficiary Master", "fetch", error);
      }
    },

    getMasterById: async (id: number | string) => {
      try {
        set({ loading: true, error: null });
        const response = await getBeneficiaryMasterById(id);
        set({
          selectedMaster: response.data.data,
          loading: false,
        });
      } catch (error) {
        set({ error: (error as any).message, loading: false });
        handleErrorResponse("Beneficiary Master", "fetch", error);
      }
    },

    getCategories: async () => {
      try {
        set({ loading: true, error: null });
        const response = await getBeneficiaryCategories();
        set({
          categories: response.data.data || [],
          loading: false,
        });
      } catch (error) {
        set({ error: (error as any).message, loading: false });
        handleErrorResponse("Categories", "fetch", error);
      }
    },

    getItemsByCategory: async (categoryId: number | string) => {
      try {
        set({ loading: true, error: null });
        const response = await getBeneficiaryValues(categoryId);
        set({
          items: response.data.data || [],
          loading: false,
        });
      } catch (error) {
        set({ error: (error as any).message, loading: false });
        handleErrorResponse("Items", "fetch", error);
      }
    },

    createCategoryType: async (data: BeneficiaryCategoryTypePayload) => {
      try {
        set({ loading: true, error: null });
        await createBeneficiaryCategoryType(data);
        const state = useBeneficiaryMasterStore.getState();
        await state.getAllMasters();
        set({ loading: false });
      } catch (error) {
        set({ error: (error as any).message, loading: false });
        handleErrorResponse("Beneficiary Master", "add", error);
      }
    },

    addMaster: async (data: BeneficiaryMasterPayload) => {
      try {
        set({ loading: true, error: null });
        await createBeneficiaryMaster(data);
        // Refresh the list
        const state = useBeneficiaryMasterStore.getState();
        await state.getAllMasters();
        set({ loading: false });
      } catch (error) {
        set({ error: (error as any).message, loading: false });
        handleErrorResponse("Beneficiary Master", "add", error);
      }
    },

    updateMaster: async (data: BeneficiaryMasterPayload) => {
      try {
        set({ loading: true, error: null });
        await updateBeneficiaryMaster(data);
        // Refresh the list
        const state = useBeneficiaryMasterStore.getState();
        await state.getAllMasters();
        set({ loading: false, selectedMaster: null });
      } catch (error) {
        set({ error: (error as any).message, loading: false });
        handleErrorResponse("Beneficiary Master", "update", error);
      }
    },

    deleteMaster: async (id: number | string) => {
      try {
        set({ loading: true, error: null });
        await deleteBeneficiaryMaster(id);
        // Refresh the list
        const state = useBeneficiaryMasterStore.getState();
        await state.getAllMasters();
        set({ loading: false });
      } catch (error) {
        set({ error: (error as any).message, loading: false });
        handleErrorResponse("Beneficiary Master", "delete", error);
      }
    },

    resetSelectedMaster: () => {
      set({ selectedMaster: null });
    },

    setLoading: (loading: boolean) => {
      set({ loading });
    },
  }),
);
