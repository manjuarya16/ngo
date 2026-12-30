import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageBreadcrumb, PaginationControls, Preloader } from "../../../components";
import { useDonationStore } from "@/store/donationStore";
import { useDonationsDashboardStore } from "@/store/donationsDashboardStore";
import { generateReceiptPdf } from "@/utils/receiptGenerator";
import {
  showConfirmDialog,
  handleSuccessResponse,
  handleErrorResponse,
  showLoadingAlert,
  closeAlert,
} from "@/utils/swalAlert";
import useModuleAccess from "@/hooks/useModuleAccess";
import {
  Gift,
  IndianRupee,
  Users,
  TrendingUp,
  CheckCircle,
  Eye,
  FileText,
  Edit2,
  Trash2,
} from "lucide-react";

/* ─────────── helpers ─────────── */
const fmtCurrency = (v: any) =>
  v == null ? "—" : `₹ ${Number(v).toLocaleString("en-IN")}`;

const fmtDate = (v: any) => {
  if (!v) return "—";
  try {
    return new Date(v).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return v;
  }
};

const statusColor: Record<string, string> = {
  Success: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300",
  Pending: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  "Under Review": "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  Failed: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
  Received: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300",
  Processing: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
};

/* ─────────── stats cards ─────────── */
const StatCard = ({
  label,
  value,
  icon,
  borderColor,
  iconBg,
  iconColor,
}: {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  borderColor: string;
  iconBg: string;
  iconColor: string;
}) => (
  <div className={`card border-b-4 ${borderColor} h-full`}>
    <div className="p-5 h-full flex flex-col justify-between">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-gray-500 text-sm dark:text-gray-400 mb-1">
            {label}
          </p>
          <h3 className="text-3xl font-bold text-gray-800 dark:text-gray-100">
            {value}
          </h3>
        </div>
        <div
          className={`w-14 h-14 rounded-2xl inline-flex items-center justify-center ${iconBg}`}
        >
          <span className={iconColor}>{icon}</span>
        </div>
      </div>
    </div>
  </div>
);

/* ─────────── main component ─────────── */
const ManageDonations = () => {
  const navigate = useNavigate();
  const {
    donations,
    donationsTotal,
    donationStats,
    donorNames,
    loading,
    dropdowns,
    fetchDonationsPaginated,
    fetchDonorNames,
    deleteDonation,
    fetchAllDropdowns,
    getDonationById,
  } = useDonationStore();

  const { data: dashData, getDonationsDashboard } = useDonationsDashboardStore();
  const kpi = dashData?.kpi;
  const kpiByStatus = dashData?.by_status ?? [];

  const [search, setSearch] = useState("");
  const [filterDonor, setFilterDonor] = useState("All");
  const [filterType, setFilterType] = useState("All");
  const [filterStatus, setFilterStatus] = useState("All");

  const { can_add, can_update, can_delete } = useModuleAccess("donation");

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);

  useEffect(() => {
    fetchAllDropdowns();
    fetchDonorNames();
    getDonationsDashboard();
  }, []);

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchDonationsPaginated({
        page: currentPage,
        limit: itemsPerPage,
        search,
        donor: filterDonor,
        type: filterType,
        status: filterStatus,
      });
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [
    currentPage,
    itemsPerPage,
    search,
    filterDonor,
    filterType,
    filterStatus,
  ]);

  const donationTypeOpts = [
    "All",
    ...(dropdowns.donation_type || []).map((d) => d.value),
  ];

  const donorOptions = ["All", ...donorNames];

  const handleGenerateReceipt = async (donation: any) => {
    showLoadingAlert(
      "Fetching donation details...",
      "Please wait while we retrieve the complete donation record.",
    );

    try {
      await getDonationById(donation.id);
      const fullDonation = useDonationStore.getState().selectedDonation;
      if (!fullDonation) {
        closeAlert();
        return;
      }
      closeAlert();
      generateReceiptPdf(fullDonation, {
        amount: fullDonation.amount,
        donation_no: fullDonation.receipt_no,
        receipt_date: fullDonation.donation_date,
      });
    } catch (error) {
      closeAlert();
      handleErrorResponse("Donation details", "fetch", error);
    }
  };

  const startIdx = (currentPage - 1) * itemsPerPage;
  const totalPages = Math.ceil(donationsTotal / itemsPerPage);
  const paginated = donations || [];

  const realTotalDonations = Number(kpi?.total_donations ?? donationStats?.totalDonations ?? donationsTotal);
  const realTotalAmount = Number(kpi?.total_raised ?? donationStats?.totalFunds ?? 0);
  const realTotalDonors = Number(kpi?.total_donors ?? donationStats?.totalDonors ?? 0);
  const realAvgDonation = Number(kpi?.avg_donation ?? donationStats?.avgDonation ?? 0);
  const realSuccessCount = (kpiByStatus as any[]).length > 0
    ? (kpiByStatus as any[])
      .filter((s: any) => ["received", "success"].includes((s.label ?? "").toLowerCase()))
      .reduce((acc: number, s: any) => acc + Number(s.count ?? 0), 0)
    : Number(donationStats?.successfulTx ?? 0);

  const handleDelete = async (id: number) => {
    const result = await showConfirmDialog(
      "Delete Donation?",
      "Are you sure you want to delete this donation record? This action cannot be undone.",
    );
    if (result.isConfirmed) {
      try {
        await deleteDonation(id);
        handleSuccessResponse("Donation", "deleted", null);
      } catch (error) {
        handleErrorResponse("Donation", "delete", error);
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* ── STAT CARDS ── */}
      <div className="grid lg:grid-cols-5 md:grid-cols-3 grid-cols-1 gap-6 items-stretch">
        <StatCard
          label="Total Donations"
          value={realTotalDonations.toLocaleString("en-IN")}
          icon={<Gift className="w-7 h-7" />}
          borderColor="border-blue-500 dark:border-blue-400"
          iconBg="bg-blue-100 dark:bg-blue-900/50"
          iconColor="text-blue-600 dark:text-blue-400"
        />
        <StatCard
          label="Total Funds"
          value={fmtCurrency(realTotalAmount)}
          icon={<IndianRupee className="w-7 h-7" />}
          borderColor="border-emerald-500 dark:border-emerald-400"
          iconBg="bg-emerald-100 dark:bg-emerald-900/50"
          iconColor="text-emerald-600 dark:text-emerald-400"
        />
        <StatCard
          label="Total Donors"
          value={realTotalDonors.toLocaleString("en-IN")}
          icon={<Users className="w-7 h-7" />}
          borderColor="border-purple-500 dark:border-purple-400"
          iconBg="bg-purple-100 dark:bg-purple-900/50"
          iconColor="text-purple-600 dark:text-purple-400"
        />
        <StatCard
          label="Average Donation"
          value={fmtCurrency(Math.round(realAvgDonation))}
          icon={<TrendingUp className="w-7 h-7" />}
          borderColor="border-amber-500 dark:border-amber-400"
          iconBg="bg-amber-100 dark:bg-amber-900/50"
          iconColor="text-amber-600 dark:text-amber-400"
        />
        <StatCard
          label="Successful Tx"
          value={realSuccessCount.toLocaleString("en-IN")}
          icon={<CheckCircle className="w-7 h-7" />}
          borderColor="border-teal-500 dark:border-teal-400"
          iconBg="bg-teal-100 dark:bg-teal-900/50"
          iconColor="text-teal-600 dark:text-teal-400"
        />
      </div>

      {/* ── TABLE CARD ── */}
      <div className="card">
        {/* Toolbar */}
        <div className="p-5 border-b border-gray-200 dark:border-gray-700">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              {can_add && (
                <button
                  id="add-donation-btn"
                  onClick={() => navigate("/apps/donations/create")}
                  className="btn btn-primary"
                >
                  <i className="mgc_add_line text-base" />
                  <span>Add Donation</span>
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 flex-1 justify-end">
              <div className="relative min-w-[200px] max-w-xs">
                <i className="mgc_search_line absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm pointer-events-none" />
                <input
                  id="donation-search"
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Donor, receipt, reference..."
                  className="form-input pl-9 pr-8 text-xs h-9 w-full rounded-lg"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch("");
                      setCurrentPage(1);
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-xs"
                  >
                    <i className="mgc_close_line" />
                  </button>
                )}
              </div>

              {/* Donor Filter */}
              <div className="relative min-w-[150px]">
                <select
                  id="filter-donor"
                  value={filterDonor}
                  onChange={(e) => {
                    setFilterDonor(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="form-select text-xs h-9 w-full rounded-lg"
                >
                  {donorOptions.map((name) => (
                    <option key={String(name)} value={String(name)}>
                      {name === "All" ? "All Donors" : String(name)}
                    </option>
                  ))}
                </select>
              </div>

              {/* Donation Type */}
              <div className="relative min-w-[140px]">
                <select
                  id="filter-type"
                  value={filterType}
                  onChange={(e) => {
                    setFilterType(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="form-select text-xs h-9 w-full rounded-lg"
                >
                  {donationTypeOpts.map((v) => (
                    <option key={String(v)} value={String(v)}>
                      {v === "All" ? "All Types" : String(v)}
                    </option>
                  ))}
                </select>
              </div>

              {/* Reset Button */}
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setFilterDonor("All");
                  setFilterType("All");
                  setFilterStatus("All");
                  setCurrentPage(1);
                }}
                className="btn btn-sm btn-light"
              >
                <i className="mgc_refresh_line text-xs" />
                <span>Reset</span>
              </button>
            </div>
          </div>
        </div>

        {/* table */}
        {loading ? (
          <div className="flex justify-center items-center p-12">
            <div className="flex flex-col items-center gap-2 text-gray-400">
              <div className="animate-spin rounded-full h-7 w-7 border-2 border-primary border-t-transparent" />
              <span className="text-xs font-medium">Loading donations...</span>
            </div>
          </div>
        ) : (
          <>
            <div className="relative overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50/75 dark:bg-gray-900/50 border-b border-gray-200/80 dark:border-gray-700">
                  <tr>
                    <th className="py-3.5 ps-6 pe-3 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 w-12">
                      #
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                      Donation No
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                      Date
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                      Donor Name
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                      Type
                    </th>
                    <th className="px-4 py-3.5 text-right text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                      Amount (₹)
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                      Payment
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                      Status
                    </th>
                    <th className="px-6 py-3.5 text-right text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700/60">
                  {paginated.length > 0 ? (
                    paginated.map((d: any, idx: number) => (
                      <tr
                        key={d.id}
                        className="hover:bg-gray-50/60 dark:hover:bg-gray-700/30 transition-colors"
                      >
                        <td className="py-3.5 ps-6 pe-3 font-medium text-xs text-gray-400">
                          {startIdx + idx + 1}
                        </td>
                        <td className="px-4 py-3.5">
                          <button
                            type="button"
                            onClick={() =>
                              navigate(`/apps/donations/detail/${d.id}`)
                            }
                            className="font-mono text-xs font-medium px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-700 text-primary hover:underline"
                          >
                            {d.receipt_no || d.donation_no || `DON-${String(d.id).padStart(3, "0")}`}
                          </button>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-gray-500 dark:text-gray-400">
                          {fmtDate(d.donation_date)}
                        </td>
                        <td className="px-4 py-3.5 font-medium text-gray-900 dark:text-gray-100">
                          {d.donor_name || "—"}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-gray-500 dark:text-gray-400">
                          {d.donation_type || "—"}
                        </td>
                        <td className="px-4 py-3.5 text-right font-medium text-gray-900 dark:text-gray-100">
                          {fmtCurrency(d.amount)}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-gray-500 dark:text-gray-400">
                          {d.payment_mode || "—"}
                        </td>
                        <td className="px-4 py-3.5 text-xs">
                          {d.payment_status || d.status ? (
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                statusColor[d.payment_status || d.status] ||
                                "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300"
                              }`}
                            >
                              {d.payment_status || d.status}
                            </span>
                          ) : (
                            <span className="text-gray-400">—</span>
                          )}
                        </td>
                        <td className="px-6 py-3.5 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => handleGenerateReceipt(d)}
                              title="Download Receipt"
                              className="p-1.5 rounded-lg text-gray-400 hover:text-emerald-600 hover:bg-gray-100 dark:hover:bg-gray-700 transition"
                            >
                              <FileText size={15} />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                navigate(`/apps/donations/detail/${d.id}`)
                              }
                              title="View Details"
                              className="p-1.5 rounded-lg text-gray-400 hover:text-primary hover:bg-gray-100 dark:hover:bg-gray-700 transition"
                            >
                              <Eye size={15} />
                            </button>
                            {can_update &&
                              ((d.payment_status || d.status)?.toLowerCase() ===
                                "processing" ||
                                d.has_processing_payment === true) && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    navigate(`/apps/donations/edit/${d.id}`)
                                  }
                                  title="Edit Donation"
                                  className="p-1.5 rounded-lg text-gray-400 hover:text-amber-600 hover:bg-gray-100 dark:hover:bg-gray-700 transition"
                                >
                                  <Edit2 size={15} />
                                </button>
                              )}
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan={9}
                        className="py-12 text-center text-gray-400 dark:text-gray-500"
                      >
                        <Gift size={40} className="mx-auto mb-2 opacity-40" />
                        No donation records found
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* pagination */}
            {donationsTotal > 0 && (
              <PaginationControls
                currentPage={currentPage}
                totalPages={totalPages}
                startIndex={startIdx}
                totalItems={donationsTotal}
                itemsPerPage={itemsPerPage}
                onPageChange={setCurrentPage}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
};

const DonationsApp = () => (
  <>
    <PageBreadcrumb
      title="Donation Management"
      name="All Donations"
      breadCrumbItems={["Home", "Donations", "All Donations"]}
    />
    <div className="mt-6">
      <ManageDonations />
    </div>
  </>
);

export default DonationsApp;
