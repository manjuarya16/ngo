import { API } from "@/config";
import commonAPI from "@/helpers/api/common";
import { DropdownOption } from "@/interface/beneficiaryInterface";

export type { DropdownOption };

// Cache for master categories to avoid repeated API calls
let masterCategoriesCache: any[] | null = null;
let cacheTimestamp: number = 0;
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

export const dropdownService = {
  // Get all beneficiary master categories (with caching)
  getMasterCategories: async () => {
    try {
      // Check if cache is valid
      const now = Date.now();
      if (masterCategoriesCache && (now - cacheTimestamp < CACHE_DURATION)) {
        console.log('Using cached master categories');
        return masterCategoriesCache;
      }

      // Fetch from API
      console.log('Fetching master categories from API');
      const response = await API.get("/beneficiarymaster/");
      const data = response.data.data || [];
      
      // Update cache
      masterCategoriesCache = data;
      cacheTimestamp = now;
      
      return data;
    } catch (error) {
      console.error("Error fetching master categories:", error);
      // Return cached data if available, even if expired
      return masterCategoriesCache || [];
    }
  },

  // Clear cache manually if needed
  clearCache: () => {
    masterCategoriesCache = null;
    cacheTimestamp = 0;
    console.log('Master categories cache cleared');
  },

  // Get master values by category parent_id (uses cached data)
  getMasterValuesByCategory: async (parentId: number) => {
    try {
      const data = await dropdownService.getMasterCategories();
      return data.filter((item: any) => item.parent_id === parentId);
    } catch (error) {
      console.error("Error fetching master values:", error);
      return [];
    }
  },

  // Get states (uses shared commonAPI cache)
  getStates: async () => {
    try {
      const response = await commonAPI.getStates();
      const data = response.data.data || [];
      const uniq = new Map<number | string, DropdownOption>();
      data.forEach((s: any) => {
        if (!uniq.has(s.id)) uniq.set(s.id, { id: s.id, label: s.name });
      });
      return Array.from(uniq.values());
    } catch (error) {
      console.error("Error fetching states:", error);
      return [];
    }
  },

  // Get cities by state_id
  getCitiesByState: async (stateId: number) => {
    try {
      const response = await API.get(`/common/getCities?state_id=${stateId}`);
      const data = response.data.data || [];
      return data.map((c: any) => ({ id: c.id, label: c.city }));
    } catch (error) {
      console.error("Error fetching cities:", error);
      return [];
    }
  },

  // Get dropdown options by parent ID
  getDropdownsByParentId: async (parentId: number) => {
    try {
      const response = await API.get(`/beneficiarymaster/values/${parentId}`);
      const data = response.data.data || [];
      return data
        .filter((item: any) => {
          const statusVal = String(item.status || "")
            .trim()
            .toLowerCase();
          return statusVal !== "i" && statusVal !== "inactive";
        })
        .map((item: any) => ({ id: item.id, label: item.type_name }));
    } catch (error) {
      console.error(`Error fetching dropdowns for parent ${parentId}:`, error);
      return [];
    }
  },

  // Get dropdown options by category name
  getDropdownsByCategory: async (categoryName: string) => {
    const isActive = (item: any) => {
      const statusVal = String(item.status || "")
        .trim()
        .toLowerCase();
      return statusVal !== "i" && statusVal !== "inactive";
    };

    const isSelfAndAncestorsActive = (item: any, list: any[]): boolean => {
      if (!isActive(item)) return false;
      if (item.parent_id === null || item.parent_id === undefined) {
        return true;
      }
      const parent = list.find((p: any) => p.id === item.parent_id);
      if (!parent) return true;
      return isSelfAndAncestorsActive(parent, list);
    };
    try {
      const allData = await dropdownService.getMasterCategories();

      // First try: categoryName matches a top-level category
      const categoryParent = allData.find(
        (item: any) =>
          String(item.type_name || "").toLowerCase() ===
            categoryName.toLowerCase() &&
          (item.parent_id === null || item.parent_id === undefined),
      );

      if (categoryParent) {
        if (!isSelfAndAncestorsActive(categoryParent, allData)) return [];
        return allData
          .filter(
            (item: any) =>
              item.parent_id === categoryParent.id &&
              isSelfAndAncestorsActive(item, allData),
          )
          .map((item: any) => ({ id: item.id, label: item.type_name }));
      }

      // Second try: categoryName might be a child item (e.g., 'Gender' under 'PERSONAL INFO')
      const childItem = allData.find(
        (item: any) =>
          String(item.type_name || "").toLowerCase() ===
          categoryName.toLowerCase(),
      );

      if (childItem) {
        if (!isSelfAndAncestorsActive(childItem, allData)) return [];
        // Prefer returning direct children of this childItem (grandchildren of top level)
        const values = allData.filter(
          (item: any) =>
            item.parent_id === childItem.id &&
            isSelfAndAncestorsActive(item, allData),
        );
        if (values && values.length > 0) {
          return values.map((v: any) => ({ id: v.id, label: v.type_name }));
        }

        // Fallback: fetch values by parent ID if there are none in the cached list
        const fallbackValues = await dropdownService.getDropdownsByParentId(
          Number(childItem.id),
        );
        if (fallbackValues && fallbackValues.length > 0) {
          return fallbackValues.filter((fv: any) => {
            const matched = allData.find((d: any) => d.id === fv.id);
            return matched ? isSelfAndAncestorsActive(matched, allData) : true;
          });
        }

        // Fallback: return siblings under the same parent
        if (childItem.parent_id) {
          return allData
            .filter(
              (item: any) =>
                item.parent_id === childItem.parent_id &&
                isSelfAndAncestorsActive(item, allData),
            )

            .map((item: any) => ({ id: item.id, label: item.type_name }));
        }
      }

      console.warn(
        `Category "${categoryName}" not found in beneficiary master data`,
      );
      return [];
    } catch (error) {
      console.error(`Error fetching ${categoryName} dropdowns:`, error);
      return [];
    }
  },
};
