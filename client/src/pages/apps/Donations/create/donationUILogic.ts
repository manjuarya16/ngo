import type { Donation } from "@/interface/donationInterface";
import { DONATION_CATEGORY_FALLBACK } from "./components/constants";

/**
 * Extract name from master item
 */
export const masterName = (item: any): string =>
  String(
    item?.type_name || item?.donation_name || item?.name || item?.label || "",
  );

/**
 * Build dropdown hierarchy from master data
 */
export const buildDonationMasterHierarchy = (donationMasters: any[]) => {
  const activeMasters = (donationMasters || []).filter(
    (item: any) => !item.deleted_at && String(item.status || "A") !== "D",
  );
  const byId = new Map<number, any>();
  const childrenByParent = new Map<number, any[]>();

  activeMasters.forEach((item: any) => {
    byId.set(Number(item.id), item);
    if (item.parent_id !== null && item.parent_id !== undefined) {
      const parentId = Number(item.parent_id);
      childrenByParent.set(parentId, [
        ...(childrenByParent.get(parentId) || []),
        item,
      ]);
    }
  });

  const categoryRoot = activeMasters.find(
    (item: any) =>
      item.parent_id === null &&
      masterName(item).toLowerCase() === "donation category",
  );
  const mainCategories = categoryRoot
    ? childrenByParent.get(Number(categoryRoot.id)) || []
    : [];
  const inKindRoot = mainCategories.find((item: any) =>
    masterName(item).toLowerCase().includes("kind"),
  );

  const collectDescendants = (rootId?: number): any[] => {
    if (!rootId) return [];
    const directChildren = childrenByParent.get(rootId) || [];
    return directChildren.flatMap((child: any) => [
      child,
      ...collectDescendants(Number(child.id)),
    ]);
  };

  const getPath = (item: any) => {
    const names: string[] = [masterName(item)];
    let parent = byId.get(Number(item.parent_id));
    while (parent && masterName(parent).toLowerCase() !== "donation category") {
      names.unshift(masterName(parent));
      parent = byId.get(Number(parent.parent_id));
    }
    return names.filter(Boolean).join(" / ");
  };

  const descendants = collectDescendants(Number(inKindRoot?.id));
  const leaves = descendants.filter(
    (item: any) => !(childrenByParent.get(Number(item.id)) || []).length,
  );
  const inKindItems = (leaves.length ? leaves : descendants).map(
    (item: any) => ({
      ...item,
      display_name: masterName(item),
      path: getPath(item),
      parent_name: masterName(byId.get(Number(item.parent_id))),
    }),
  );

  return {
    mainCategories,
    inKindItems,
    inKindRoot,
  };
};

/**
 * Build donation category options
 */
export const buildDonationCategoryOptions = (
  hierarchy: any,
  mergeOptsCallback: (options: any[], key: any) => any,
) => {
  if (hierarchy.mainCategories.length > 0) {
    return hierarchy.mainCategories.map((item: any) => ({
      label: masterName(item),
      value: masterName(item),
    }));
  }
  return mergeOptsCallback(DONATION_CATEGORY_FALLBACK, "donation_category");
};

/**
 * Build options from donation master by matching root category name
 */
export const buildMasterOptionsByCategory = (
  donationMasters: any[],
  rootCategoryName: string,
): { label: string; value: string }[] => {
  const activeMasters = (donationMasters || []).filter(
    (item: any) => !item.deleted_at && String(item.status || "A") !== "D",
  );

  const rootCategory = activeMasters.find(
    (item: any) =>
      item.parent_id === null &&
      masterName(item).toLowerCase() === rootCategoryName.toLowerCase(),
  );

  if (!rootCategory) return [];

  return activeMasters
    .filter((item: any) => Number(item.parent_id) === Number(rootCategory.id))
    .map((item: any) => ({
      label: masterName(item),
      value: masterName(item),
    }));
};

/**
 * Build donation type options from master hierarchy
 */
export const buildDonationTypeOptions = (
  donationMasters: any[],
  mergeOptsCallback: (options: any[], key: any) => any,
) => {
  const activeMasters = (donationMasters || []).filter(
    (item: any) => !item.deleted_at && String(item.status || "A") !== "D",
  );

  const donationTypeRoot = activeMasters.find(
    (item: any) =>
      item.parent_id === null &&
      masterName(item).toLowerCase() === "donation type",
  );

  if (!donationTypeRoot) return mergeOptsCallback([], "donation_type");

  const typeChildren = activeMasters
    .filter((item: any) => item.parent_id === Number(donationTypeRoot.id))
    .map((item: any) => ({
      label: masterName(item),
      value: masterName(item),
    }));

  return typeChildren.length > 0
    ? typeChildren
    : mergeOptsCallback([], "donation_type");
};

/**
 * Check if donation is in-kind type
 */
export const isInKindDonationType = (donationCategory: string | undefined) =>
  String(donationCategory || "")
    .toLowerCase()
    .includes("kind");

/**
 * Check if donation is monetary type
 */
export const isMonetaryDonationType = (donationCategory: string | undefined) =>
  Boolean(donationCategory) &&
  !String(donationCategory || "")
    .toLowerCase()
    .includes("kind");

const CONSUMABLE_CATEGORY_HINTS = [
  "food",
  "medicine",
  "clothing",
  "education",
  "hygiene",
  "general",
];

const normalizeItemTypeText = (value?: string | null) =>
  String(value || "")
    .trim()
    .toLowerCase();

export const isConsumableStockItem = (
  stockItem: any,
  assetItems: any[] = [],
) => {
  if (!stockItem) return false;

  if (stockItem.asset_item_id) return false;

  const itemName = normalizeItemTypeText(stockItem.name);
  const itemCode = normalizeItemTypeText(stockItem.code);
  const category = normalizeItemTypeText(stockItem.category);

  const hasMatchingAssetItem = (assetItems || []).some((assetItem: any) => {
    const assetName = normalizeItemTypeText(assetItem?.name);
    const assetCode = normalizeItemTypeText(assetItem?.code);
    const assetStatus = String(assetItem?.status || "").toUpperCase();
    return (
      (assetStatus === "A" || assetStatus === "ACTIVE") &&
      (assetName === itemName ||
        assetCode === itemCode ||
        assetName === itemCode ||
        assetCode === itemName)
    );
  });

  if (hasMatchingAssetItem) return false;

  if (category && !CONSUMABLE_CATEGORY_HINTS.includes(category)) {
    return false;
  }

  return true;
};

/**
 * Filter in-kind items by search term
 */
export const filterInKindItems = (items: any[], searchTerm: string) =>
  items.filter((item: any) =>
    `${item.display_name || ""} ${item.path || ""}`
      .toLowerCase()
      .includes(searchTerm.toLowerCase()),
  );

/**
 * Build consumable items list from Stock Master.
 * Stock master is 3-level: root(id=1) → categories(parent=1) → items(parent=category).
 * Only leaf items (depth=2, parent is a category not the root) should show.
 */
export const buildConsumableItemsFromStockMaster = (
  allMasters: any[],
): any[] => {
  // Find all root nodes (parent_id = null)
  const roots = allMasters.filter(
    (m: any) => m.parent_id === null || String(m.parent_id) === "null",
  );
  if (!roots.length) return [];

  // Pick the root that has the most direct active children (the real Items master root)
  let bestRoot = roots[0];
  let bestChildCount = 0;
  for (const r of roots) {
    const childCount = allMasters.filter(
      (m: any) => Number(m.parent_id) === Number(r.id) && m.status === "A",
    ).length;
    if (childCount > bestChildCount) {
      bestChildCount = childCount;
      bestRoot = r;
    }
  }
  const rootId = Number(bestRoot.id);

  // categories = direct children of root
  const categoryIds = new Set(
    allMasters
      .filter((m: any) => Number(m.parent_id) === rootId && m.status === "A")
      .map((m: any) => Number(m.id)),
  );

  // leaf items = children of categories (not root)
  return allMasters
    .filter(
      (m: any) => categoryIds.has(Number(m.parent_id)) && m.status === "A" && String(m.consumable_type) !== "3",
    )
    .map((m: any) => {
      const cat = allMasters.find(
        (c: any) => Number(c.id) === Number(m.parent_id),
      );
      const catName = cat?.type_name || "General";
      return {
        id: m.id,
        stock_master_item_id: m.id,
        display_name: m.type_name,
        path: `In-Kind / Consumable / ${catName}`,
        donation_category: `In-Kind / Consumable / ${catName}`,
        item_name: m.type_name,
        source: "stock",
      };
    });
};

/**
 * Build non-consumable items list from Asset Items (quantity-tracked).
 * asset_items has: id, name, category_id, category_name, status
 */
export const buildNonConsumableItemsFromAssetCategories = (
  assetItems: any[],
): any[] => {
  return (assetItems || [])
    .filter((item: any) => item.status === "A" || item.status === "Active")
    .map((item: any) => ({
      id: item.id,
      asset_item_id: item.id,
      asset_category_id: item.category_id,
      display_name: item.name,
      path: `In-Kind / Non-Consumable / ${item.category_name || "General"}`,
      donation_category: `In-Kind / Non-Consumable / ${item.category_name || "General"}`,
      item_name: item.name,
      source: "asset",
    }));
};

/**
 * Map dropdown options from database
 */
export const dbOpts = (dropdowns: any, key: keyof any) =>
  (dropdowns[key] || []).map((d: any) => ({ label: d.label, value: d.value }));

/**
 * Merge static and database options
 */
export const mergeOpts = (
  dropdowns: any,
  staticOpts: { label: string; value: string }[],
  key: keyof any,
) => {
  const db = dbOpts(dropdowns, key);
  if (db.length > 0) return db;
  return staticOpts;
};
