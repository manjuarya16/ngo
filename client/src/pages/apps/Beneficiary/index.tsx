import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { PageBreadcrumb } from "../../../components";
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

      <div className="card mb-4 p-5 border border-slate-200/80 dark:border-slate-700/80 shadow-sm">
        <div className="flex flex-wrap justify-between items-center gap-4 mb-5 border-b border-slate-200/80 dark:border-slate-700/80 pb-4">
          <div>
            <h3 className="text-xl font-semibold text-slate-900 dark:text-white">
              All Beneficiaries
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {/* Search, filter, and manage beneficiary records. */}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {can_add && (
              <button
                type="button"
                onClick={() => navigate("/apps/beneficiary/create")}
                className="btn bg-blue-600 text-white"              >
                <i className="mgc_add_circle_line me-2"></i>
                Add Beneficiary
              </button>

            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 mb-4">
          <div className="relative w-[460px] max-w-full">
            <input
              type="text"
              placeholder="Search by name, code, mobile"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              className="form-input w-full pe-10 text-sm"
            />
            <span className="absolute inset-y-0 end-3 flex items-center text-slate-400">
              <i className="mgc_search_line text-lg" />
            </span>
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="form-select text-sm w-[190px]"
          >
            {["All", "Active", "Inactive", "Under Review"].map((option) => (
              <option key={option} value={option}>
                {option === "All" ? "All Status" : option}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleResetFilters}
            className="btn bg-dark/25 text-sm font-medium text-slate-900 dark:text-slate-200/70 hover:text-white hover:bg-dark/90 w-[100px]"
          >
            Reset
          </button>
        </div>
      </div>

      <div className="card">
        {isLoading ? (
          <div className="flex justify-center items-center h-64">
            <div className="text-center">
              <i className="mgc_loading_line text-4xl animate-spin mb-2"></i>
              <p className="text-gray-500">Loading beneficiaries...</p>
            </div>
          </div>
        ) : beneficiaries.length === 0 ? (
          <div className="flex justify-center items-center h-64">
            <div className="text-center">
              <i className="mgc_inbox_line text-4xl text-gray-300 mb-2"></i>
              <p className="text-gray-500">No beneficiaries found</p>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full table-fixed min-w-[900px] divide-y divide-slate-200 dark:divide-slate-700 text-sm">
              <colgroup>
                <col style={{ width: "12%" }} />
                <col style={{ width: "22%" }} />
                <col style={{ width: "8%" }} />
                <col style={{ width: "8%" }} />
                <col style={{ width: "6%" }} />
                <col style={{ width: "13%" }} />
                <col style={{ width: "9%" }} />
                <col style={{ width: "10%" }} />
                <col style={{ width: "12%" }} />
              </colgroup>
              <thead className="bg-slate-50 dark:bg-slate-900">
                <tr>
                  <th className="py-3.5 ps-4 pe-3 text-left text-xs font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                    Beneficiary Code
                  </th>
                  <th className="px-3 py-3.5 text-left text-xs font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                    Name
                  </th>
                  <th className="px-3 py-3.5 text-left text-xs font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                    Entity
                  </th>
                  <th className="px-3 py-3.5 text-left text-xs font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                    Gender
                  </th>
                  <th className="px-3 py-3.5 text-left text-xs font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                    Age
                  </th>
                  <th className="px-3 py-3.5 text-left text-xs font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                    Mobile Number
                  </th>
                  {/* <th className="px-3 py-3.5 text-left text-xs font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                    Caste Category
                  </th> */}
                  <th className="px-3 py-3.5 text-left text-xs font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                    Status
                  </th>
                  <th className="px-3 py-3.5 text-left text-xs font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                    Added On
                  </th>
                  <th className="px-3 py-3.5 text-center text-xs font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-slate-800 divide-y divide-slate-200 dark:divide-slate-700">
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
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/50"
                    >
                      <td className="px-4 py-4 text-sm font-medium text-slate-900 dark:text-slate-100">
                        <span className="block truncate" title={beneficiary.beneficiary_code || String(beneficiary.id)}>
                          {beneficiary.beneficiary_code || beneficiary.id}
                        </span>
                      </td>
                      <td className="px-3 py-4 text-sm text-slate-700 dark:text-slate-300">
                        <span className="block truncate" title={fullName}>
                          {fullName}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 text-sm text-slate-700 dark:text-slate-300">
                        {(beneficiary as any).entity || "-"}
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 text-sm text-slate-700 dark:text-slate-300">
                        {beneficiary.gender || "-"}
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 text-sm text-slate-700 dark:text-slate-300">
                        {age}
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 text-sm text-slate-700 dark:text-slate-300">
                        {beneficiary.mobile_no || "-"}
                      </td>
                      {/* <td className="whitespace-nowrap px-3 py-4 text-sm text-slate-700 dark:text-slate-300">
                        {beneficiary.caste_category || "-"}
                      </td> */}
                      <td className="whitespace-nowrap px-3 py-4 text-sm">
                        {getStatusBadge(beneficiary.status)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 text-sm text-slate-500 dark:text-slate-400">
                        {formattedDate}
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 text-center text-sm font-medium">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => handleView(beneficiary)}
                            title="View"
                            className="p-1.5 rounded-lg text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors"
                          >
                            <i className="mgc_eye_2_line text-base"></i>
                          </button>
                          {can_update && (
                            <button
                              onClick={() => handleEdit(beneficiary)}
                              title="Edit"
                              className="p-1.5 rounded-lg text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/30 transition-colors"
                            >
                              <i className="mgc_edit_line text-base"></i>
                            </button>
                          )}
                          {can_delete && (
                            <button
                              onClick={() => handleDelete(beneficiary)}
                              disabled={isDeleting}
                              title="Delete"
                              className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors"
                            >
                              <i className="mgc_delete_line text-base"></i>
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

        {!isLoading && (
          <div className="flex justify-between items-center px-4 py-3 bg-white dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700">
            <div className="text-sm text-slate-500">
              Showing {(currentPage - 1) * itemsPerPage + 1} to{" "}
              {Math.min(currentPage * itemsPerPage, totalItems)} of{" "}
              {totalItems} entries
            </div>
            <div className="flex gap-1">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="btn bg-dark/25 text-slate-900 dark:text-slate-200/70 hover:bg-dark/90 hover:text-white disabled:opacity-50 px-3 py-1 text-sm"
              >
                Previous
              </button>
              <span className="px-3 py-1 text-sm flex items-center">
                Page {currentPage} of {totalPages}
              </span>
              <button
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                disabled={currentPage === totalPages || totalPages === 0}
                className="btn bg-dark/25 text-slate-900 dark:text-slate-200/70 hover:bg-dark/90 hover:text-white disabled:opacity-50 px-3 py-1 text-sm"
              >
                Next
              </button>
            </div>
          </div>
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
