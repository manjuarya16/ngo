import { dropdownService, DropdownOption } from "../services/dropdownService";
import { DropdownCache } from "@/interface/beneficiaryInterface";

let dropdownCache: DropdownCache = {};

export const dropdownMapperService = {
  // Preload all dropdown categories
  preloadAllDropdowns: async () => {
    const categories = [
      "Gender",
      "Marital Status",
      "Religion",
      "Caste Category",
      "Mother Tongue",
      "Nationality",
      "Blood Group",
      "Vulnerability Type",
      "ID Type",
      "Education Status",
      "Skill Training",
      "School Type",
      "Account Type",
      "Relation",
    ];

    try {
      const results = await Promise.all(
        categories.map(async (category) => {
          const options =
            await dropdownService.getDropdownsByCategory(category);
          return { category, options };
        }),
      );

      results.forEach(({ category, options }) => {
        dropdownCache[category] = options;
      });

      // Also load states
      const states = await dropdownService.getStates();
      dropdownCache["State"] = states;

      return dropdownCache;
    } catch (error) {
      console.error("Error preloading dropdowns:", error);
      return dropdownCache;
    }
  },

  // Get label for a dropdown value
  getLabel: (
    category: string,
    id: number | string | null | undefined,
  ): string => {
    if (!id) return "-";

    const options = dropdownCache[category];
    if (!options) return String(id);

    const option = options.find((opt) => String(opt.id) === String(id));

    return option ? option.label : String(id);
  },

  // Get options for a category (from cache or fetch)
  getOptions: async (category: string): Promise<DropdownOption[]> => {
    if (dropdownCache[category]) {
      return dropdownCache[category];
    }

    const options = await dropdownService.getDropdownsByCategory(category);
    dropdownCache[category] = options;
    return options;
  },

  // Cache a category's options
  cacheCategory: (category: string, options: DropdownOption[]) => {
    dropdownCache[category] = options;
  },

  // Get all cached dropdowns
  getCachedDropdowns: () => dropdownCache,

  // Clear cache
  clearCache: () => {
    dropdownCache = {};
  },
};
