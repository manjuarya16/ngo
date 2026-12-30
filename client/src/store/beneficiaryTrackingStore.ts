import { create } from "zustand";
import { API } from "@/config";
import { handleErrorResponse } from "@/utils/swalAlert";
import type { BeneficiaryTrackingStore } from "@/interface/beneficiaryTrackingInterface";
import { useStockStore } from "./stockStore";

export const useBeneficiaryTrackingStore = create<BeneficiaryTrackingStore>(
  (set) => ({
    trackingList: [],
    error: null,
    loading: false,

    getTrackingList: async () => {
      set({
        loading: true,
        error: null,
      });

      try {
        const response = await API.get("/beneficiarytracking");

        set({
          trackingList: response?.data?.data ?? [],
          loading: false,
        });
      } catch (error: unknown) {
        const errorMessage =
          error instanceof Error
            ? error.message
            : "Failed to fetch tracking records";

        set({
          error: errorMessage,
          loading: false,
          trackingList: [],
        });

        handleErrorResponse("Beneficiary Tracking", "fetch", error);
      }
    },

    createTrackingRecord: async (data: any) => {
      const response = await API.post("/beneficiarytracking/add", data);
      const stockState = useStockStore.getState();
      await Promise.all([
        stockState.getItems(),
        stockState.getSummary(),
        stockState.getLedger(),
        stockState.getStockOut(),
      ]).catch((err) => console.error("Failed to sync stock store:", err));
      return response;
    },

    deleteTrackingRecord: async (id: number | string) => {
      const response = await API.delete(`/beneficiarytracking/delete/${id}`);
      const stockState = useStockStore.getState();
      await Promise.all([
        stockState.getItems(),
        stockState.getSummary(),
        stockState.getLedger(),
        stockState.getStockOut(),
      ]).catch((err) => console.error("Failed to sync stock store:", err));
      return response;
    },

    deleteTrackingByBeneficiary: async (beneficiaryId: number | string) => {
      const response = await API.delete(`/beneficiarytracking/delete/beneficiary/${beneficiaryId}`);
      const stockState = useStockStore.getState();
      await Promise.all([
        stockState.getItems(),
        stockState.getSummary(),
        stockState.getLedger(),
        stockState.getStockOut(),
      ]).catch((err) => console.error("Failed to sync stock store:", err));
      return response;
    },

    getTrackingById: (id: number | string) =>
      API.get(`/beneficiarytracking/${id}`),

    getBeneficiaryTrackingHistory: (beneficiaryId: number | string) =>
      API.get(`/beneficiarytracking/history/beneficiary/${beneficiaryId}`),

    updateTrackingRecord: async (data: any) => {
      const response = await API.put("/beneficiarytracking/update", data);
      const stockState = useStockStore.getState();
      await Promise.all([
        stockState.getItems(),
        stockState.getSummary(),
        stockState.getLedger(),
        stockState.getStockOut(),
      ]).catch((err) => console.error("Failed to sync stock store:", err));
      return response;
    },
  }),
);
