import type { Asset, AssetCategory, AssetCondition, AssetStatus, StatCardProps, PaginationProps } from "@/interface/assetInterface";

// ─────────────────────────────────────────────────────────────
// FORMAT HELPERS
// ─────────────────────────────────────────────────────────────

export const formatCurrency = (value: number | string | null | undefined): string => {
  if (value == null || value === "") return "—";
  return `₹ ${Number(value).toLocaleString("en-IN")}`;
};

export const formatDate = (value: string | null | undefined): string => {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return value;
  }
};

// ─────────────────────────────────────────────────────────────
// STATUS / CONDITION BADGE COLORS
// ─────────────────────────────────────────────────────────────

export const assetStatusColor: Record<AssetStatus, string> = {
  Active: "bg-green-100 text-green-700",
  "Under Maintenance": "bg-yellow-100 text-yellow-700",
  Disposed: "bg-red-100 text-red-700",
  Lost: "bg-gray-100 text-gray-600",
};

export const assetConditionColor: Record<AssetCondition, string> = {
  Good: "bg-green-100 text-green-700",
  Fair: "bg-blue-100 text-blue-700",
  Poor: "bg-orange-100 text-orange-700",
  Damaged: "bg-red-100 text-red-700",
  "Under Repair": "bg-yellow-100 text-yellow-700",
};

export const acquisitionTypeLabel: Record<string, string> = {
  Purchase: "Purchase",
  Donation_InKind: "Donation (In-Kind)",
  Self_Entry: "Self Entry",
};

// ─────────────────────────────────────────────────────────────
// STAT CARD COMPONENT
// ─────────────────────────────────────────────────────────────

export const StatCard = ({ label, value, icon, bg, iconColor }: StatCardProps) => {
  const borderMap: Record<string, string> = {
    "bg-primary/20 text-primary": "border-blue-500 dark:border-blue-400",
    "bg-success/20 text-success": "border-emerald-500 dark:border-emerald-400",
    "bg-dark/10 text-dark": "border-gray-400 dark:border-gray-500",
    "bg-warning/20 text-warning": "border-amber-500 dark:border-amber-400",
  };
  return (
    <div className={`card border-b-4 ${borderMap[bg] || "border-gray-400"} h-full`}>
      <div className="p-5 h-full flex flex-col justify-between">
        <div className="flex justify-between items-start">
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">{label}</p>
            <h3 className="text-3xl font-bold text-gray-800 dark:text-gray-100">{value}</h3>
          </div>
          <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${bg}`}>
            <i className={`${icon} text-2xl ${iconColor}`} />
          </div>
        </div>
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────
// PAGINATION COMPONENT
// ─────────────────────────────────────────────────────────────

export const Pagination = ({
  currentPage,
  totalPages,
  startIndex,
  totalItems,
  itemsPerPage,
  onPageChange,
}: PaginationProps) => {
  if (totalItems === 0) return null;

  const buildPageNumbers = (): (number | "...")[] => {
    if (totalPages <= 7) return Array.from({ length: totalPages }, (_, index) => index + 1);
    if (currentPage <= 4) return [1, 2, 3, 4, 5, "...", totalPages];
    if (currentPage >= totalPages - 3)
      return [1, "...", totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
    return [1, "...", currentPage - 1, currentPage, currentPage + 1, "...", totalPages];
  };

  return (
    <div className="flex flex-wrap justify-between items-center px-5 py-4 gap-3">
      <span className="text-sm text-gray-500 dark:text-gray-400">
        Showing {startIndex + 1} to {Math.min(startIndex + itemsPerPage, totalItems)} of {totalItems} entries
      </span>
      <div className="flex items-center gap-1">
        <button
          onClick={() => onPageChange(1)}
          disabled={currentPage === 1}
          className="btn btn-sm px-2 disabled:opacity-40"
        >
          <i className="mgc_arrow_left_double_line" />
        </button>
        <button
          onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          disabled={currentPage === 1}
          className="btn btn-sm px-2 disabled:opacity-40"
        >
          <i className="mgc_arrow_left_line" />
        </button>
        {buildPageNumbers().map((pageNumber, index) =>
          pageNumber === "..." ? (
            <span key={`ellipsis-${index}`} className="px-2 text-gray-400">…</span>
          ) : (
            <button
              key={`page-${pageNumber}`}
              onClick={() => onPageChange(Number(pageNumber))}
              className={`btn btn-sm px-3 ${
                currentPage === pageNumber
                  ? "bg-primary text-white"
                  : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300"
              }`}
            >
              {pageNumber}
            </button>
          ),
        )}
        <button
          onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
          disabled={currentPage === totalPages || totalPages === 0}
          className="btn btn-sm px-2 disabled:opacity-40"
        >
          <i className="mgc_arrow_right_line" />
        </button>
        <button
          onClick={() => onPageChange(totalPages)}
          disabled={currentPage === totalPages || totalPages === 0}
          className="btn btn-sm px-2 disabled:opacity-40"
        >
          <i className="mgc_arrow_right_double_line" />
        </button>
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────
// EMPTY STATE
// ─────────────────────────────────────────────────────────────

export const EmptyState = ({ message, icon = "mgc_box_3_line" }: { message: string; icon?: string }) => (
  <tr>
    <td colSpan={100} className="py-12 text-center text-gray-400 dark:text-gray-500">
      <i className={`${icon} text-4xl block mb-2 opacity-40`} />
      {message}
    </td>
  </tr>
);

// ─────────────────────────────────────────────────────────────
// FILTER HELPERS
// ─────────────────────────────────────────────────────────────

export const filterAssets = (
  assetList: Asset[],
  searchQuery: string,
  selectedCategory: string,
  selectedStatus: string,
): Asset[] => {
  const query = searchQuery.toLowerCase();
  return assetList.filter((asset) => {
    const matchesSearch =
      !query ||
      asset.asset_name.toLowerCase().includes(query) ||
      (asset.asset_code || "").toLowerCase().includes(query) ||
      (asset.assigned_to_name || "").toLowerCase().includes(query) ||
      (asset.location_detail || "").toLowerCase().includes(query);
    const matchesCategory =
      selectedCategory === "All" ||
      String(asset.category_id) === selectedCategory;
    const matchesStatus =
      selectedStatus === "All" || asset.status === selectedStatus;
    return matchesSearch && matchesCategory && matchesStatus;
  });
};

export const buildCategoryOptions = (categoryList: AssetCategory[]) => [
  { value: "All", label: "All Categories" },
  ...categoryList
    .filter((category) => category.status === "A")
    .map((category) => ({ value: String(category.id), label: category.name })),
];

export const ASSET_STATUS_OPTIONS: AssetStatus[] = [
  "Active",
  "Under Maintenance",
  "Disposed",
  "Lost",
];

export const ASSET_CONDITION_OPTIONS: AssetCondition[] = [
  "Good",
  "Fair",
  "Poor",
  "Damaged",
  "Under Repair",
];

export const ACQUISITION_TYPE_OPTIONS = [
  { value: "Purchase", label: "Purchase" },
  { value: "Donation_InKind", label: "Donation (In-Kind)" },
  { value: "Self_Entry", label: "Self Entry" },
];

export const MOVEMENT_TYPE_OPTIONS = [
  { value: "Assign", label: "Assign" },
  { value: "Transfer", label: "Transfer" },
  { value: "Return", label: "Return" },
  { value: "Sent_For_Repair", label: "Sent For Repair" },
  { value: "Received_From_Repair", label: "Received From Repair" },
];

export const DISPOSAL_TYPE_OPTIONS = [
  { value: "Write_Off", label: "Write Off" },
  { value: "Sold", label: "Sold" },
  { value: "Donated_Out", label: "Donated Out" },
  { value: "Destroyed", label: "Destroyed" },
  { value: "Lost", label: "Lost" },
];

export const MAINTENANCE_STATUS_OPTIONS = ["Completed", "Pending", "In Progress"];
