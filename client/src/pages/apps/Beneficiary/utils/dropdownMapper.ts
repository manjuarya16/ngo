import { dropdownService } from "../services/dropdownService";
import type {
  DropdownOption,
  DropdownCache,
} from "@/interface/beneficiaryInterface";

// Global cache for dropdown options
let dropdownCache: DropdownCache = {};
let cacheInitialized = false;

/**
 * Initialize the dropdown cache by fetching all dropdown options
 * Should be called once when the app/module loads
 */
let _initFlight: Promise<void> | null = null;

export const initializeDropdownCache = (): Promise<void> => {
  if (cacheInitialized) return Promise.resolve();
  if (_initFlight) return _initFlight;

  _initFlight = (async () => {
    try {
      const categories = [
        "Gender", "Marital Status", "Blood Group", "Caste Category",
        "Religion", "Vulnerability Type", "ID Type", "Education",
        "Occupation", "Relation", "Document Type", "Account Type",
        "School Type", "Occupation Status", "Education Status",
        "Skill Type", "Occupation Type", "Mother Tongue", "Nationality",
        "Entity Type", "Organization Type",
      ];

      // Warm the master categories cache first (single API call)
      await dropdownService.getMasterCategories();

      // Then fetch states + all categories in parallel
      const [statesResult, ...categoryResults] = await Promise.all([
        dropdownService.getStates().catch(() => []),
        ...categories.map((cat) =>
          dropdownService.getDropdownsByCategory(cat).catch(() => [])
        ),
      ]);

      dropdownCache["state"] = statesResult as any[];
      categories.forEach((cat, i) => {
        dropdownCache[cat.toLowerCase().replace(/\s+/g, "_")] = categoryResults[i] as any[];
      });

      cacheInitialized = true;
    } catch (error) {
      console.error("Failed to initialize dropdown cache:", error);
    } finally {
      _initFlight = null;
    }
  })();

  return _initFlight;
};

/**
 * Get the display name for a dropdown value by category and ID
 * Returns the label/name if found, otherwise returns the ID as string
 */
export const getDropdownLabel = (
  category: string,
  id: number | string | undefined | null,
): string => {
  if (id === null || id === undefined) return "";

  // Normalize category name
  const normalizedCategory = category.toLowerCase().replace(/[_\s]/g, "_");

  let options = dropdownCache[normalizedCategory];

  // If not found, try different variations
  if (!options) {
    // Try the category as-is (in case it's already normalized)
    options = dropdownCache[category];
  }

  if (!options && normalizedCategory === "occupation_work_type") {
    options = dropdownCache["occupation_type"];
  }

  if (!options || options.length === 0) {
    return String(id);
  }

  const option = options.find((opt) => {
    // Handle both numeric and string IDs
    return String(opt.id) === String(id) || opt.id === id;
  });

  return option ? option.label : String(id);
};

/**
 * Get multiple dropdown labels at once
 * Returns an object with category -> {id: label} mapping
 */
export const getMultipleDropdownLabels = (mappings: {
  [category: string]: number | string | undefined;
}): { [key: string]: string } => {
  const result: { [key: string]: string } = {};

  for (const [category, id] of Object.entries(mappings)) {
    result[category] = getDropdownLabel(category, id);
  }

  return result;
};

/**
 * Get all cached options for a category
 * Useful for rendering dropdowns
 */
export const getCachedOptions = (category: string): DropdownOption[] => {
  return dropdownCache[category] || [];
};

/**
 * Manually add/update options for a category
 * Can be used if you fetch dropdown options in a component
 */
export const setCategoryOptions = (
  category: string,
  options: DropdownOption[],
): void => {
  dropdownCache[category] = options;
};

/**
 * Clear the cache (useful for testing or when data needs refresh)
 */
export const clearCache = (): void => {
  dropdownCache = {};
  cacheInitialized = false;
};

/**
 * Get cache status (for debugging)
 */
export const getCacheStatus = (): {
  initialized: boolean;
  categories: string[];
  totalOptions: number;
} => {
  const categories = Object.keys(dropdownCache);
  const totalOptions = categories.reduce(
    (sum, cat) => sum + (dropdownCache[cat]?.length || 0),
    0,
  );

  return {
    initialized: cacheInitialized,
    categories,
    totalOptions,
  };
};

export default {
  initializeDropdownCache,
  getDropdownLabel,
  getMultipleDropdownLabels,
  getCachedOptions,
  setCategoryOptions,
  clearCache,
  getCacheStatus,
};
