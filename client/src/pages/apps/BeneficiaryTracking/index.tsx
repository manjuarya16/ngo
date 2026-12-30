import { useEffect, useState } from "react";
import { PageBreadcrumb } from "../../../components";
import { useBeneficiaryTrackingStore } from "@/store/beneficiaryTrackingStore";
import { Preloader } from "@/components";
import { useNavigate } from "react-router-dom";
import {
  handleErrorResponse,
  handleSuccessResponse,
  showConfirmDialog,
} from "@/utils/swalAlert";
import useModuleAccess from "@/hooks/useModuleAccess";
const BeneficiaryTrackingStatistics = ({
  trackingList,
}: {
  trackingList: any[];
}) => {
  const cards = [
    {
      count: trackingList.length,
      label: "Total Beneficiaries",
      icon: "mgc_group_line",
      bg: "bg-blue-100",
      iconColor: "text-blue-600",
    },
  ];
  return (
    <div className="grid lg:grid-cols-4 md:grid-cols-2 grid-cols-1 gap-6 mb-6">
      {cards.map((card) => (
        <div key={card.label} className="card border-b-4 border-blue-500">
          <div className="p-5">
            <div className="flex justify-between items-center">
              <div>
                <p className="text-gray-500 text-sm dark:text-gray-400 mb-1">
                  {card.label}
                </p>
                <h3 className="text-3xl font-bold text-gray-800 dark:text-gray-100">
                  {card.count}
                </h3>
              </div>
              <div className="w-14 h-14 rounded-2xl inline-flex items-center justify-center bg-blue-100 dark:bg-blue-900/50">
                <i
                  className={`${card.icon} text-3xl text-blue-600 dark:text-blue-400`}
                ></i>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

const BeneficiaryTrackingManagement = () => {
  const {
    trackingList,
    loading,
    getTrackingList,
    deleteTrackingByBeneficiary,
  } = useBeneficiaryTrackingStore();
  const { can_add, can_update, can_delete } = useModuleAccess(
    "beneficiary-tracking-item",
  );
  const navigate = useNavigate();

  const handleDelete = async (id: number) => {
    const result = await showConfirmDialog(
      "Delete tracking history?",
      "Are you sure you want to delete all tracking records for this beneficiary?",
    );
    if (!result.isConfirmed) return;

    try {
      await deleteTrackingByBeneficiary(id);
      await getTrackingList();
      await handleSuccessResponse("Beneficiary Tracking", "deleted", null);
    } catch (err) {
      console.error(err);
      await handleErrorResponse("Beneficiary Tracking", "delete", err);
    }
  };

  const [searchQuery, setSearchQuery] = useState("");
  const [filteredTrackingList, setFilteredTrackingList] = useState<any[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(20);

  useEffect(() => {
    getTrackingList();
  }, []);

  useEffect(() => {
    let filtered = trackingList;

    if (searchQuery.trim()) {
      filtered = trackingList.filter(
        (tracking: any) =>
          tracking.beneficiary_code
            ?.toLowerCase()
            .includes(searchQuery.toLowerCase()) ||
          tracking.first_name
            ?.toLowerCase()
            .includes(searchQuery.toLowerCase()) ||
          tracking.middle_name
            ?.toLowerCase()
            .includes(searchQuery.toLowerCase()) ||
          tracking.last_name
            ?.toLowerCase()
            .includes(searchQuery.toLowerCase()) ||
          tracking.mobile_no?.includes(searchQuery),
      );
    }

    setFilteredTrackingList(filtered);
    setCurrentPage(1);
  }, [trackingList, searchQuery]);

  const totalPages = Math.ceil(filteredTrackingList.length / itemsPerPage);

  const startIndex = (currentPage - 1) * itemsPerPage;

  const paginatedData = filteredTrackingList.slice(
    startIndex,
    startIndex + itemsPerPage,
  );

  return (
    <>
      <PageBreadcrumb
        title="Beneficiary Tracking"
        name="Beneficiary Tracking"
        breadCrumbItems={["Apps", "Beneficiary Tracking"]}
      />

      <div className="mt-6">
        <BeneficiaryTrackingStatistics trackingList={trackingList || []} />

        <div className="card">
          {/* Header Buttons */}
          <div className="flex flex-wrap justify-between items-center gap-3 p-6">
            {can_add && (
              <button
                onClick={() => navigate("/apps/beneficiary-tracking/create")}
                className="btn bg-blue-600 text-white"
              >
                <i className="mgc_add_circle_line me-3"></i> Add Tracking
              </button>
            )}
          </div>

          {/* Search Section */}
          <div className="grid gap-4 p-6 md:grid-cols-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Search
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={searchQuery}
                  placeholder="Search Beneficiary..."
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="form-input w-full pe-10"
                />

                <span className="absolute inset-y-0 end-3 flex items-center text-slate-400">
                  <i className="mgc_search_line text-lg" />
                </span>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center items-center p-8">
              <Preloader />
            </div>
          ) : (
            <>
              <div className="relative overflow-hidden">
                <table className="w-full table-fixed divide-y divide-gray-300 dark:divide-gray-700">
                  <thead className="bg-slate-300 bg-opacity-20 border-t dark:bg-slate-800">
                    <tr>
                      <th className="py-3.5 ps-4 pe-3 text-left text-sm font-semibold text-gray-900 dark:text-gray-200">
                        Beneficiary Code
                      </th>

                      <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900 dark:text-gray-200">
                        First Name
                      </th>

                      <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900 dark:text-gray-200">
                        Middle Name
                      </th>

                      <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900 dark:text-gray-200">
                        Last Name
                      </th>

                      <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900 dark:text-gray-200">
                        Mobile Number
                      </th>

                      <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900 dark:text-gray-200">
                        Village
                      </th>

                      <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900 dark:text-gray-200">
                        Total Distributions
                      </th>

                      <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900 dark:text-gray-200">
                        Last Distribution Date
                      </th>
                      <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900 dark:text-gray-200">
                        Subtypes
                      </th>
                      <th className="px-3 py-3.5 text-center text-sm font-semibold text-gray-900 dark:text-gray-200">
                        Actions
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                    {paginatedData.length > 0 ? (
                      paginatedData.map((tracking: any, index: number) => (
                        <tr key={index}>
                          <td className="py-4 ps-4 pe-3 text-sm font-medium text-gray-900 dark:text-gray-200 break-words">
                            <b>{tracking.beneficiary_code || "-"}</b>
                          </td>

                          <td className="py-4 px-3 text-sm break-words">
                            {tracking.first_name || "-"}
                          </td>

                          <td className="py-4 px-3 text-sm break-words">
                            {tracking.middle_name || "-"}
                          </td>

                          <td className="py-4 px-3 text-sm break-words">
                            {tracking.last_name || "-"}
                          </td>

                          <td className="py-4 px-3 text-sm break-words">
                            {tracking.mobile_no || "-"}
                          </td>

                          <td className="py-4 px-3 text-sm break-words">
                            {tracking.village || "-"}
                          </td>

                          <td className="py-4 px-3 text-sm break-words">
                            {tracking.total_distributions || "-"}
                          </td>

                          <td className="py-4 px-3 text-sm break-words">
                            {tracking.last_distribution_date
                              ? new Date(tracking.last_distribution_date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
                              : "-"}
                          </td>
                          <td
                            className="py-4 px-3 text-sm break-words max-w-[200px]"
                            title={tracking.subtypes ? tracking.subtypes.replace(/\s*\([^)]*\)/g, "") : "-"}
                          >
                            {tracking.subtypes ? tracking.subtypes.replace(/\s*\([^)]*\)/g, "") : "-"}
                          </td>
                          <td className="py-4 px-3 text-center text-sm font-medium">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                onClick={() =>
                                  navigate(
                                    `/apps/beneficiary-tracking/detail/${tracking.beneficiary_id || tracking.id}`,
                                  )
                                }
                                title="View"
                                className="p-1.5 rounded-lg text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors"
                              >
                                <i className="mgc_eye_2_line text-base"></i>
                              </button>
                              {can_update && (
                                <button
                                  onClick={() =>
                                    navigate(
                                      `/apps/beneficiary-tracking/edit/${tracking.beneficiary_id || tracking.id}`,
                                    )
                                  }
                                  title="Edit"
                                  className="p-1.5 rounded-lg text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/30 transition-colors"
                                >
                                  <i className="mgc_edit_line text-base"></i>
                                </button>
                              )}
                              {can_delete && (
                                <button
                                  onClick={() =>
                                    handleDelete(
                                      tracking.beneficiary_id || tracking.id,
                                    )
                                  }
                                  title="Delete"
                                  className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors"
                                >
                                  <i className="mgc_delete_line text-base"></i>
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td
                          colSpan={10}
                          className="py-4 text-center text-gray-500 dark:text-gray-400"
                        >
                          No records found
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {totalPages > 1 && (
                <div className="flex justify-between items-center p-4">
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    Showing {startIndex + 1} to{" "}
                    {Math.min(
                      startIndex + itemsPerPage,
                      filteredTrackingList.length,
                    )}{" "}
                    of {filteredTrackingList.length} entries
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() =>
                        setCurrentPage(Math.max(1, currentPage - 1))
                      }
                      disabled={currentPage === 1}
                      className="btn btn-sm"
                    >
                      Previous
                    </button>

                    {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                      (page) => (
                        <button
                          key={page}
                          onClick={() => setCurrentPage(page)}
                          className={`btn btn-sm ${currentPage === page
                            ? "bg-blue-600 text-white"
                            : "bg-gray-200 dark:bg-gray-700"
                            }`}
                        >
                          {page}
                        </button>
                      ),
                    )}

                    <button
                      onClick={() =>
                        setCurrentPage(Math.min(totalPages, currentPage + 1))
                      }
                      disabled={currentPage === totalPages}
                      className="btn btn-sm"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
};

export default BeneficiaryTrackingManagement;
