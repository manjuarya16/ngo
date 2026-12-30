import { create } from "zustand";
import API from "@/config";
import { handleErrorResponse } from "@/utils/swalAlert";
import type {
  AssetStore,
  AssetPayload,
  AssetCategoryPayload,
  AssetMovementPayload,
  AssetMaintenancePayload,
  AssetDisposalPayload,
  AssetOutPayload,
  Asset,
} from "@/interface/assetInterface";

export const useAssetStore = create<AssetStore>((set, get) => ({
  // ── existing state ──
  assets: [],
  selectedAsset: null,
  categories: [],
  movements: [],
  maintenanceRecords: [],
  disposals: [],
  summary: null,
  pendingInKindItems: [],
  loading: false,
  error: null,

  // ── asset master state ──
  assetMasters: [],
  // ── asset items state ──
  assetItems: [],
  assetItemsTotal: 0,
  selectedAssetItem: null,
  assetItemSummary: null,
  assetStats: null,
  // ── asset in / ledger state ──
  assetInRecords: [],
  assetInTotal: 0,
  assetOutRecords: [],
  assetLedger: [],

  // ── Asset Master Actions ──

  fetchAllAssetMaster: async () => {
    try {
      set({ loading: true, error: null });
      const response = await API.get("/asset/master");
      set({ assetMasters: response.data.data || [], loading: false });
    } catch (error) {
      set({ loading: false, error: (error as any).message });
      handleErrorResponse("Asset Master", "fetch", error);
    }
  },

  addAssetMaster: async (data) => {
    try {
      set({ loading: true, error: null });
      await API.post("/asset/master/add", data);
      await get().fetchAllAssetMaster();
      set({ loading: false });
    } catch (error) {
      set({ loading: false, error: (error as any).message });
      handleErrorResponse("Asset Master", "add", error);
    }
  },

  updateAssetMaster: async (data) => {
    try {
      set({ loading: true, error: null });
      await API.put("/asset/master/update", data);
      await get().fetchAllAssetMaster();
      set({ loading: false });
    } catch (error) {
      set({ loading: false, error: (error as any).message });
      handleErrorResponse("Asset Master", "update", error);
    }
  },

  deleteAssetMaster: async (id) => {
    try {
      set({ loading: true, error: null });
      await API.delete(`/asset/master/delete/${id}`);
      await get().fetchAllAssetMaster();
      await get().fetchAssetItems();
      set({ loading: false });
    } catch (error) {
      set({ loading: false, error: (error as any).message });
      handleErrorResponse("Asset Master", "delete", error);
    }
  },

  // ── Asset Items Actions ──

  fetchAssetItems: async () => {
    try {
      set({ loading: true, error: null });
      const response = await API.get("/asset/items");
      set({ assetItems: response.data.data || [], loading: false });
    } catch (error) {
      set({ loading: false, error: (error as any).message });
      handleErrorResponse("Asset Items", "fetch", error);
    }
  },

  fetchAssetItemsPaginated: async (page, limit, search, categoryId) => {
    try {
      set({ loading: true, error: null });
      const offset = (page - 1) * limit;
      let url = `/asset/items/paginated?limit=${limit}&offset=${offset}`;
      if (search) url += `&search=${encodeURIComponent(search)}`;
      if (categoryId && categoryId !== "All") url += `&category_id=${categoryId}`;
      
      const response = await API.get(url);
      set({ 
        assetItems: response.data.data || [], 
        assetItemsTotal: response.data.total || 0,
        assetStats: response.data.stats || null,
        loading: false 
      });
    } catch (error) {
      set({ loading: false, error: (error as any).message });
      handleErrorResponse("Asset Items Paginated", "fetch", error);
    }
  },

  fetchAssetItemById: async (id) => {
    try {
      set({ loading: true, error: null });
      const response = await API.get(`/asset/items/${id}`);
      set({ selectedAssetItem: response.data.data, loading: false });
    } catch (error) {
      set({ loading: false, error: (error as any).message });
      handleErrorResponse("Asset Item", "fetch", error);
    }
  },

  fetchAssetItemHistory: async (id) => {
    try {
      set({ loading: true, error: null });
      const response = await API.get(`/asset/items/${id}/history`);
      set({ loading: false });
      return response.data.data;
    } catch (error) {
      set({ loading: false, error: (error as any).message });
      handleErrorResponse("Asset Item History", "fetch", error);
      return null;
    }
  },

  addAssetItem: async (data) => {
    try {
      set({ loading: true, error: null });
      const response = await API.post("/asset/items/add", data);
      await get().fetchAssetItems();
      set({ loading: false });
      return response.data.data?.id || null;
    } catch (error) {
      set({ loading: false, error: (error as any).message });
      handleErrorResponse("Asset Item", "add", error);
      return null;
    }
  },

  updateAssetItem: async (data) => {
    try {
      set({ loading: true, error: null });
      await API.put("/asset/items/update", data);
      await get().fetchAssetItems();
      set({ loading: false });
      return true;
    } catch (error) {
      set({ loading: false, error: (error as any).message });
      handleErrorResponse("Asset Item", "update", error);
      return false;
    }
  },

  deleteAssetItem: async (id) => {
    try {
      set({ loading: true, error: null });
      await API.delete(`/asset/items/delete/${id}`);
      await get().fetchAssetItems();
      set({ loading: false });
      return true;
    } catch (error) {
      set({ loading: false, error: (error as any).message });
      handleErrorResponse("Asset Item", "delete", error);
      return false;
    }
  },

  fetchAssetItemSummary: async () => {
    try {
      const response = await API.get("/asset/items/summary");
      set({ assetItemSummary: response.data.data || null });
    } catch {
      set({ assetItemSummary: null });
    }
  },

  // ── Asset In / Ledger Actions ──

  fetchAssetInPaginated: async (page, limit, search) => {
    try {
      set({ loading: true, error: null });
      const offset = (page - 1) * limit;
      let url = `/asset/in/paginated?limit=${limit}&offset=${offset}`;
      if (search) url += `&search=${encodeURIComponent(search)}`;
      
      const response = await API.get(url);
      set({ 
        assetInRecords: response.data.data || [], 
        assetInTotal: response.data.total || 0,
        loading: false 
      });
    } catch (error) {
      set({ loading: false, error: (error as any).message });
      handleErrorResponse("Asset Receipts Paginated", "fetch", error);
    }
  },

  fetchAssetIn: async () => {
    try {
      set({ loading: true, error: null });
      const response = await API.get("/asset/in");
      set({ assetInRecords: response.data.data || [], loading: false });
    } catch (error) {
      set({ loading: false, error: (error as any).message });
      handleErrorResponse("Asset In", "fetch", error);
    }
  },

  addAssetIn: async (data) => {
    try {
      set({ loading: true, error: null });
      await API.post("/asset/in/add", data);
      set({ loading: false });
      return true;
    } catch (error) {
      set({ loading: false, error: (error as any).message });
      handleErrorResponse("Asset In", "add", error);
      return false;
    }
  },

  fetchAssetLedger: async (itemId) => {
    try {
      set({ loading: true, error: null });
      const params = itemId ? { item_id: itemId } : {};
      const response = await API.get("/asset/ledger", { params });
      set({ assetLedger: response.data.data || [], loading: false });
    } catch (error) {
      set({ loading: false, error: (error as any).message });
      handleErrorResponse("Asset Ledger", "fetch", error);
    }
  },

  fetchAssetOut: async (itemId) => {
    try {
      set({ loading: true, error: null });
      const params = itemId ? { item_id: itemId } : {};
      const response = await API.get("/asset/out", { params });
      set({ assetOutRecords: response.data.data || [], loading: false });
    } catch (error) {
      set({ loading: false, error: (error as any).message });
      handleErrorResponse("Asset Out", "fetch", error);
    }
  },

  addAssetOut: async (data: AssetOutPayload) => {
    try {
      set({ loading: true, error: null });
      await API.post("/asset/out/add", data);
      await get().fetchAssetOut();
      await get().fetchAssetItems();
      await get().fetchAssetLedger();
      set({ loading: false });
      return true;
    } catch (error) {
      set({ loading: false, error: (error as any).message });
      handleErrorResponse("Asset Out", "add", error);
      return false;
    }
  },

  // ── Category Actions ──

  fetchCategories: async () => {
    try {
      set({ loading: true, error: null });
      const response = await API.get("/asset/categories");
      set({ categories: response.data.data || [], loading: false });
    } catch (error) {
      set({ loading: false, error: (error as any).message });
      handleErrorResponse("Asset Categories", "fetch", error);
    }
  },

  saveCategory: async (data: AssetCategoryPayload) => {
    try {
      set({ loading: true, error: null });
      await API.post("/asset/categories/save", data);
      await get().fetchCategories();
      set({ loading: false });
      return true;
    } catch (error) {
      set({ loading: false, error: (error as any).message });
      handleErrorResponse("Asset Category", data.id ? "update" : "add", error);
      return false;
    }
  },

  deleteCategory: async (categoryId: number) => {
    try {
      set({ loading: true, error: null });
      await API.delete(`/asset/categories/delete/${categoryId}`);
      await get().fetchCategories();
      set({ loading: false });
      return true;
    } catch (error) {
      set({ loading: false, error: (error as any).message });
      handleErrorResponse("Asset Category", "delete", error);
      return false;
    }
  },

  // ── Asset Actions ──

  fetchAssets: async (filters = {}) => {
    try {
      set({ loading: true, error: null });
      const response = await API.get("/asset/list", { params: filters });
      set({ assets: response.data.data || [], loading: false });
    } catch (error) {
      set({ loading: false, error: (error as any).message });
      handleErrorResponse("Assets", "fetch", error);
    }
  },

  fetchAssetById: async (assetId: number | string) => {
    try {
      set({ loading: true, error: null });
      const response = await API.get(`/asset/detail/${assetId}`);
      const fetchedAsset: Asset = response.data.data;
      set({ selectedAsset: fetchedAsset, loading: false });
      return fetchedAsset;
    } catch (error) {
      set({ loading: false, error: (error as any).message });
      handleErrorResponse("Asset", "fetch", error);
      return null;
    }
  },

  saveAsset: async (data: AssetPayload) => {
    try {
      set({ loading: true, error: null });
      const response = await API.post("/asset/save", data);
      await get().fetchAssets();
      await get().fetchSummary();
      set({ loading: false });
      return response.data.data?.id || null;
    } catch (error) {
      set({ loading: false, error: (error as any).message });
      handleErrorResponse("Asset", data.id ? "update" : "add", error);
      return null;
    }
  },

  deleteAsset: async (assetId: number | string) => {
    try {
      set({ loading: true, error: null });
      await API.delete(`/asset/delete/${assetId}`);
      await get().fetchAssets();
      await get().fetchSummary();
      set({ loading: false });
      return true;
    } catch (error) {
      set({ loading: false, error: (error as any).message });
      handleErrorResponse("Asset", "delete", error);
      return false;
    }
  },

  fetchSummary: async () => {
    try {
      const response = await API.get("/asset/summary");
      set({ summary: response.data.data || null });
    } catch {
      set({ summary: null });
    }
  },

  fetchPendingInKindItems: async () => {
    try {
      const response = await API.get("/asset/pending-inkind-items");
      set({ pendingInKindItems: response.data.data || [] });
    } catch (error) {
      set({ pendingInKindItems: [] });
      handleErrorResponse("Pending In-Kind Items", "fetch", error);
    }
  },

  // ── Movement Actions ──

  fetchMovements: async (assetId?: number | string) => {
    try {
      set({ loading: true, error: null });
      const response = await API.get("/asset/movements", {
        params: assetId ? { asset_id: assetId } : {},
      });
      set({ movements: response.data.data || [], loading: false });
    } catch (error) {
      set({ loading: false, error: (error as any).message });
      handleErrorResponse("Asset Movements", "fetch", error);
    }
  },

  addMovement: async (data: AssetMovementPayload) => {
    try {
      set({ loading: true, error: null });
      await API.post("/asset/movements/add", data);
      await get().fetchMovements();
      await get().fetchAssets();
      set({ loading: false });
      return true;
    } catch (error) {
      set({ loading: false, error: (error as any).message });
      handleErrorResponse("Asset Movement", "add", error);
      return false;
    }
  },

  // ── Maintenance Actions ──

  fetchMaintenance: async (assetId?: number | string) => {
    try {
      set({ loading: true, error: null });
      const response = await API.get("/asset/maintenance", {
        params: assetId ? { asset_id: assetId } : {},
      });
      set({ maintenanceRecords: response.data.data || [], loading: false });
    } catch (error) {
      set({ loading: false, error: (error as any).message });
      handleErrorResponse("Maintenance Records", "fetch", error);
    }
  },

  saveMaintenance: async (data: AssetMaintenancePayload) => {
    try {
      set({ loading: true, error: null });
      await API.post("/asset/maintenance/save", data);
      await get().fetchMaintenance();
      await get().fetchAssets();
      set({ loading: false });
      return true;
    } catch (error) {
      set({ loading: false, error: (error as any).message });
      handleErrorResponse("Maintenance", data.id ? "update" : "add", error);
      return false;
    }
  },

  deleteMaintenance: async (maintenanceId: number | string) => {
    try {
      set({ loading: true, error: null });
      await API.delete(`/asset/maintenance/delete/${maintenanceId}`);
      await get().fetchMaintenance();
      set({ loading: false });
      return true;
    } catch (error) {
      set({ loading: false, error: (error as any).message });
      handleErrorResponse("Maintenance Record", "delete", error);
      return false;
    }
  },

  // ── Disposal Actions ──

  fetchDisposals: async (assetId?: number | string) => {
    try {
      set({ loading: true, error: null });
      const response = await API.get("/asset/disposals", {
        params: assetId ? { asset_id: assetId } : {},
      });
      set({ disposals: response.data.data || [], loading: false });
    } catch (error) {
      set({ loading: false, error: (error as any).message });
      handleErrorResponse("Disposals", "fetch", error);
    }
  },

  addDisposal: async (data: AssetDisposalPayload) => {
    try {
      set({ loading: true, error: null });
      await API.post("/asset/disposals/add", data);
      await get().fetchDisposals();
      await get().fetchAssets();
      await get().fetchSummary();
      set({ loading: false });
      return true;
    } catch (error) {
      set({ loading: false, error: (error as any).message });
      handleErrorResponse("Asset Disposal", "add", error);
      return false;
    }
  },

  // ── Helpers ──

  setSelectedAsset: (asset: Asset | null) => {
    set({ selectedAsset: asset });
  },
}));
