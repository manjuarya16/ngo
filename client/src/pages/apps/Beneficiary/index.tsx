import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { PageBreadcrumb, PaginationControls } from "@/components";
import { beneficiaryService } from "@/store/beneficiaryStore";
import {
  initializeDropdownCache,
  getDropdownLabel,
  clearCache
} from "./utils/dropdownMapper";
import { Beneficiary } from "@/interface/beneficiaryInterface";
import {
  handleErrorResponse,
  handleSuccessResponse,
  showConfirmDialog,
} from "@/utils/swalAlert";
import useModuleAccess from "@/hooks/useModuleAccess";

const normalizeBeneficiaryStatus = (status?: string | null) => {
  const normalized = String(status ?? "").trim().toLowerCase();

  if (["active", "a", "1"].includes(normalized)) {
    return "active";
  }

  if (["inactive", "i", "0"].includes(normalized)) {
    return "inactive";
  }

  if (
    ["pending", "under review", "under_review", "underview", "review"].includes(
      normalized,
    )
  ) {
    return "under review";
  }

  return "other";
};

const getStatusSummary = (beneficiaries: Beneficiary[]) => {
  const summary = {
    total: beneficiaries.length,
    active: 0,
    inactive: 0,
    underReview: 0,
  };

  beneficiaries.forEach((beneficiary) => {
    const status = normalizeBeneficiaryStatus(beneficiary.status);

    if (status === "active") {
      summary.active += 1;
    } else if (status === "inactive") {
      summary.inactive += 1;
    } else if (status === "under review") {
      summary.underReview += 1;
    }
  });

  return summary;
};

const BeneficiaryStatistics = ({
  total,
  active,
  inactive,
  underReview,
}: {
  total: number;
  active: number;
  inactive: number;
  underReview: number;
}) => {
  const cards = [
    {
      count: total,
      label: "Total Beneficiaries",
      icon: "mgc_user_3_line",
      bg: "bg-primary/20",
      iconColor: "text-primary",
    },
    {
      count: active,
      label: "Active Beneficiaries",
      icon: "mgc_check_line",
      bg: "bg-success/20",
      iconColor: "text-success",
    },
    {
      count: inactive,
      label: "Inactive Beneficiaries",
      icon: "mgc_user_remove_line",
      bg: "bg-warning/20",
      iconColor: "text-warning",
    },
    {
      label: "Under Review Beneficiaries",
      count: underReview,
      icon: "mgc_time_line",
      bg: "bg-dark/10",
      iconColor: "text-dark",
    },
  ];

  const borderColors = [
    "border-blue-500",
    "border-green-500",
    "border-yellow-500",
    "border-gray-500",
  ];
  const bgColors = [
    "bg-blue-100 dark:bg-blue-900/50",
    "bg-green-100 dark:bg-green-900/50",
    "bg-yellow-100 dark:bg-yellow-900/50",
    "bg-gray-100 dark:bg-gray-700/50",
  ];
  const iconColors = [
    "text-blue-600 dark:text-blue-400",
    "text-green-600 dark:text-green-400",
    "text-yellow-600 dark:text-yellow-400",
    "text-gray-600 dark:text-gray-400",
  ];

  return (
    <div className="grid lg:grid-cols-4 md:grid-cols-2 grid-cols-1 gap-6 mb-6">
      {cards.map((c, i) => (
        <div key={c.label} className={`card border-b-4 ${borderColors[i]} h-full`}>
          <div className="p-5 h-full flex flex-col justify-between">
            <div className="flex justify-between items-center">
              <div>
                <p className="text-gray-500 text-sm dark:text-gray-400 mb-1">
                  {c.label}
                </p>
                <h3 className="text-3xl font-bold text-gray-800 dark:text-gray-100">
                  {c.count}
                </h3>
              </div>
              <div
                className={`w-16 h-16 rounded-2xl inline-flex items-center justify-center ${bgColors[i]}`}
              >
                <i className={`${c.icon} text-3xl ${iconColors[i]}`}></i>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

const ManageBeneficiary = () => {
  const navigate = useNavigate();
  const { can_add, can_update, can_delete } =
    useModuleAccess("beneficiary-item");
  const [beneficiaries, setBeneficiaries] = useState<Beneficiary[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [activeCount, setActiveCount] = useState(0);
  const [inactiveCount, setInactiveCount] = useState(0);
  const [underReviewCount, setUnderReviewCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(20);

  useEffect(() => {
    // Force clear cache once on mount to ensure new categories like Entity Type are fetched
    clearCache();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadBeneficiaries();
    }, 300);
    return () => clearTimeout(timer);
  }, [currentPage, searchTerm, statusFilter]);

  const loadBeneficiaries = async () => {
    setIsLoading(true);
    try {
      await initializeDropdownCache();
      const result = await beneficiaryService.getBeneficiariesPaginated(currentPage, itemsPerPage, searchTerm, statusFilter);
      const mapped = (result.data || []).map((item: any) => ({
        ...item,
        gender: getDropdownLabel("gender", item.gender_id ?? item.gender),
        caste_category: getDropdownLabel(
          "caste_category",
          item.caste_category_id ?? item.caste_category,
        ),
        entity: item.entity_type_name || getDropdownLabel("Entity Type", item.entity_type),
      }));
      setBeneficiaries(mapped);
      setTotalItems(result.total || 0);

      setActiveCount(result.active_count || 0);
      setInactiveCount(result.inactive_count || 0);
      setUnderReviewCount(result.under_review_count || 0);
    } catch (error: any) {
      handleErrorResponse("Beneficiaries", "load", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleView = (beneficiary: Beneficiary) =>
    navigate(`/apps/beneficiary/detail/${beneficiary.id}`, {
      state: { beneficiary },
    });
  const handleEdit = (beneficiary: Beneficiary) =>
    navigate(`/apps/beneficiary/edit/${beneficiary.id}`, {
      state: { beneficiary },
    });

  const handleDelete = async (beneficiary: Beneficiary) => {
    const result = await showConfirmDialog(
      "Are you sure?",
      `Delete beneficiary ${beneficiary.first_name} ${beneficiary.last_name}?`,
    );

    if (result.isConfirmed) {
      setIsDeleting(true);
      try {
        await beneficiaryService.deleteBeneficiary(beneficiary.id);
        handleSuccessResponse("Beneficiary", "deleted", null);
        loadBeneficiaries();
      } catch (error: any) {
        handleErrorResponse("Beneficiary", "delete", error);
      } finally {
        setIsDeleting(false);
      }
    }
  };

  const handleStatusToggle = async (beneficiary: Beneficiary) => {
    try {
      const newStatus = beneficiary.status === "active" ? "inactive" : "active";
      await beneficiaryService.updateBeneficiary(beneficiary.id, {
        status: newStatus,
      } as any);
      handleSuccessResponse(
        "Beneficiary status",
        `changed to ${newStatus}`,
        null,
      );
      setBeneficiaries(
        beneficiaries.map((b) =>
          b.id === beneficiary.id ? { ...b, status: newStatus } : b,
        ),
      );
    } catch (error: any) {
      handleErrorResponse("Beneficiary status", "update", error);
    }
  };

  const getStatusBadge = (status?: string) => {
    const statusLower = (status || "active").toLowerCase();
    if (statusLower === "active")
      return (
        <div className="inline-flex items-center gap-1.5 py-1 px-3 rounded text-xs text-white font-medium bg-success/90">
          Active
        </div>
      );
    if (statusLower === "inactive")
      return (
        <div className="inline-flex items-center gap-1.5 py-1 px-3 rounded text-xs text-white font-medium bg-warning/90">
          Inactive
        </div>
      );
    return (
      <div className="inline-flex items-center gap-1.5 py-1 px-3 rounded text-xs text-white font-medium bg-dark/80">
        Under Review
      </div>
    );
  };

  const totalBeneficiaries = totalItems;
  const activeBeneficiaries = activeCount;
  const inactiveBeneficiaries = inactiveCount;
  const underReviewBeneficiaries = underReviewCount;

  const totalPages = Math.ceil(totalItems / itemsPerPage);

  useEffect(() => {
    if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(totalPages);
    }
    if (totalPages === 0 && currentPage !== 1) {
      setCurrentPage(1);
    }
  }, [currentPage, totalPages]);

  const handleResetFilters = () => {
    setSearchTerm("");
    setStatusFilter("All");
  };

  return (
    <>
      <PageBreadcrumb
        title="Beneficiaries List"
        name="Beneficiary"
        breadCrumbItems={["Apps", "Beneficiary", "Beneficiaries List"]}
      />
      <div className="mt-6">
        <BeneficiaryStatistics
          total={totalBeneficiaries}
          active={activeBeneficiaries}
          inactive={inactiveBeneficiaries}
          underReview={underReviewBeneficiaries}
        />

        <div className="card">
          {/* Toolbar */}
          <div className="p-5 border-b border-gray-200 dark:border-gray-700">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                {can_add && (
                  <button
                    type="button"
                    onClick={() => navigate("/apps/beneficiary/create")}
                    className="btn btn-primary"
                  >
                    <i className="mgc_add_line text-base" />
                    <span>Add Beneficiary</span>
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3 flex-1 justify-end">
                <div className="relative min-w-[220px] max-w-xs">
                  <i className="mgc_search_line absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Search name, code, mobile..."
                    value={searchTerm}
                    onChange={(e) => {
                      setSearchTerm(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="form-input pl-9 pr-8 text-xs h-9 w-full rounded-lg"
                  />
                  {searchTerm && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchTerm("");
                        setCurrentPage(1);
                      }}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-xs"
                    >
                      <i className="mgc_close_line" />
                    </button>
                  )}
                </div>

                <div className="relative min-w-[150px]">
                  <select
                    value={statusFilter}
                    onChange={(e) => {
                      setStatusFilter(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="form-select text-xs h-9 w-full rounded-lg"
                  >
                    {["All", "Active", "Inactive", "Under Review"].map((option) => (
                      <option key={option} value={option}>
                        {option === "All" ? "All Status" : option}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="btn btn-sm btn-light"
                >
                  <i className="mgc_refresh_line text-xs" />
                  <span>Reset</span>
                </button>
              </div>
            </div>
          </div>

          {/* Table */}
          {isLoading ? (
            <div className="flex justify-center items-center h-64">
              <div className="flex flex-col items-center gap-2 text-gray-400">
                <div className="animate-spin rounded-full h-7 w-7 border-2 border-primary border-t-transparent" />
                <span className="text-xs font-medium">Loading beneficiaries...</span>
              </div>
            </div>
          ) : beneficiaries.length === 0 ? (
            <div className="flex justify-center items-center h-64">
              <div className="flex flex-col items-center gap-2 text-gray-400">
                <i className="mgc_user_3_line text-3xl" />
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
                  No beneficiaries found
                </p>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50/75 dark:bg-gray-900/50 border-b border-gray-200/80 dark:border-gray-700">
                  <tr>
                    <th className="py-3.5 ps-6 pe-3 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                      Code
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                      Name
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                      Entity
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                      Gender
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                      Age
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                      Mobile Number
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                      Status
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                      Added On
                    </th>
                    <th className="px-6 py-3.5 text-right text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700/60">
                  {beneficiaries.map((beneficiary) => {
                    const fullName =
                      `${beneficiary.first_name} ${beneficiary.middle_name || ""} ${beneficiary.last_name || ""}`.trim();
                    const formattedDate = beneficiary.created_at
                      ? new Date(beneficiary.created_at).toLocaleDateString(
                        "en-GB",
                      )
                      : "-";
                    const age = beneficiary.dob
                      ? Math.max(
                        0,
                        new Date().getFullYear() -
                        new Date(beneficiary.dob).getFullYear(),
                      )
                      : "-";

                    return (
                      <tr
                        key={beneficiary.id}
                        className="hover:bg-gray-50/60 dark:hover:bg-gray-700/30 transition-colors"
                      >
                        <td className="py-3.5 ps-6 pe-3">
                          <span className="font-mono text-xs font-medium px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300">
                            {beneficiary.beneficiary_code || beneficiary.id}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 font-medium text-gray-900 dark:text-gray-100">
                          {fullName}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-gray-500 dark:text-gray-400">
                          {(beneficiary as any).entity || "-"}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-gray-500 dark:text-gray-400">
                          {beneficiary.gender || "-"}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-gray-500 dark:text-gray-400">
                          {age}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-gray-500 dark:text-gray-400 font-mono">
                          {beneficiary.mobile_no || "-"}
                        </td>
                        <td className="px-4 py-3.5">
                          {getStatusBadge(beneficiary.status)}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-gray-500 dark:text-gray-400">
                          {formattedDate}
                        </td>
                        <td className="px-6 py-3.5 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => handleView(beneficiary)}
                              title="View"
                              className="p-1.5 rounded-lg text-gray-400 hover:text-primary hover:bg-gray-100 dark:hover:bg-gray-700 transition"
                            >
                              <i className="mgc_eye_2_line text-base" />
                            </button>
                            {can_update && (
                              <button
                                type="button"
                                onClick={() => handleEdit(beneficiary)}
                                title="Edit"
                                className="p-1.5 rounded-lg text-gray-400 hover:text-amber-600 hover:bg-gray-100 dark:hover:bg-gray-700 transition"
                              >
                                <i className="mgc_edit_line text-base" />
                              </button>
                            )}
                            {can_delete && (
                              <button
                                type="button"
                                onClick={() => handleDelete(beneficiary)}
                                disabled={isDeleting}
                                title="Delete"
                                className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-gray-100 dark:hover:bg-gray-700 transition"
                              >
                                <i className="mgc_delete_line text-base" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Footer Pagination */}
          {!isLoading && beneficiaries.length > 0 && (
            <PaginationControls
              currentPage={currentPage}
              totalPages={totalPages}
              startIndex={(currentPage - 1) * itemsPerPage}
              totalItems={totalItems}
              itemsPerPage={itemsPerPage}
              onPageChange={setCurrentPage}
            />
          )}
        </div>
      </div>
    </>
  );
};

export default function BeneficiaryApp() {
  return (
    <div>
      <ManageBeneficiary />
    </div>
  );
}
