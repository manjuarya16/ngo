import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageBreadcrumb, Preloader } from "../../../components";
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
  Search,
  X,
  PlusCircle,
  Eye,
  FileText,
  Edit2,
  ArrowUp,
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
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

const donationTypeColor: Record<string, string> = {
  CSR: "bg-blue-100 text-blue-700",
  "Individual Donor": "bg-purple-100 text-purple-700",
  "Trust / Foundation": "bg-green-100 text-green-700",
  "Government Grant": "bg-orange-100 text-orange-700",
  "Other NGO": "bg-pink-100 text-pink-700",
};

const statusColor: Record<string, string> = {
  Success: "bg-green-100 text-green-700",
  Pending: "bg-yellow-100 text-yellow-700",
  "Under Review": "bg-yellow-100 text-yellow-700",
  Failed: "bg-red-100 text-red-700",
  Received: "bg-green-100 text-green-700",
  Processing: "bg-blue-100 text-blue-700",
};

/* ─────────── stats cards ─────────── */
const borderColors: Record<string, string> = {
  "bg-blue-100": "border-blue-500",
  "bg-green-100": "border-green-500",
  "bg-purple-100": "border-purple-500",
  "bg-orange-100": "border-orange-500",
  "bg-teal-100": "border-teal-500",
};
const iconBgMap: Record<string, string> = {
  "bg-blue-100": "bg-blue-100 dark:bg-blue-900/50",
  "bg-green-100": "bg-green-100 dark:bg-green-900/50",
  "bg-purple-100": "bg-purple-100 dark:bg-purple-900/50",
  "bg-orange-100": "bg-orange-100 dark:bg-orange-900/50",
  "bg-teal-100": "bg-teal-100 dark:bg-teal-900/50",
};

const StatCard = ({
  label,
  value,
  icon,
  bg,
  iconColor,
  growth,
}: {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  bg: string;
  iconColor: string;
  growth?: string;
}) => (
  <div
    className={`card border-b-4 h-full ${borderColors[bg] || "border-gray-400"}`}
  >
    <div className="p-4 h-full flex flex-col justify-between">
      <div className="flex items-center justify-between gap-2">
        <div className="flex-1 min-w-0">
          <p className="text-gray-500 text-xs dark:text-gray-400 mb-1 truncate">
            {label}
          </p>
          <h3 className="text-base font-bold text-gray-800 dark:text-gray-100 leading-snug break-words">
            {value}
          </h3>
          {growth && (
            <p className="text-xs text-green-600 mt-1 whitespace-nowrap flex items-center gap-1">
              <ArrowUp size={12} />
              {growth} <span className="text-gray-400">This Month</span>
            </p>
          )}
        </div>
        <div
          className={`w-10 h-10 shrink-0 rounded-xl flex items-center justify-center ${iconBgMap[bg] || bg}`}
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

  /* ── real KPI from dashboard endpoint (full DB totals) ── */
  const { data: dashData, getDonationsDashboard } = useDonationsDashboardStore();
  const kpi = dashData?.kpi;
  const kpiByStatus = dashData?.by_status ?? [];

  /* filters */
  const [search, setSearch] = useState("");
  const [filterDonor, setFilterDonor] = useState("All");
  const [filterType, setFilterType] = useState("All");
  const [filterStatus, setFilterStatus] = useState("All");

  const { can_add, can_update, can_delete } = useModuleAccess("donations-list");

  /* pagination */
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);

  useEffect(() => {
    fetchDonorNames();
    fetchAllDropdowns();
    void getDonationsDashboard();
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

  /* filter options mapped from donation master */
  const donationTypeOpts = [
    "All",
    ...(dropdowns.donation_type || []).map((d) => d.value),
  ];

  const paymentStatusOpts = [
    "All",
    "Received",
    "Processing",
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

  /* pagination */
  const totalPages = Math.ceil(donationsTotal / itemsPerPage);
  const startIdx = (currentPage - 1) * itemsPerPage;
  const paginated = donations || [];

  /* ── real stats from KPI (full DB totals, not just current page) ── */
  const realTotalDonations = Number(kpi?.total_donations ?? donationStats?.totalDonations ?? donationsTotal);
  const realTotalAmount = Number(kpi?.total_raised ?? donationStats?.totalFunds ?? 0);
  const realTotalDonors = Number(kpi?.total_donors ?? donationStats?.totalDonors ?? 0);
  const realAvgDonation = Number(kpi?.avg_donation ?? donationStats?.avgDonation ?? 0);
  /* sum Received + Success statuses from by_status for successful count */
  const realSuccessCount = (kpiByStatus as any[]).length > 0
    ? (kpiByStatus as any[])
      .filter((s: any) => ["received", "success"].includes((s.label ?? "").toLowerCase()))
      .reduce((acc: number, s: any) => acc + Number(s.count ?? 0), 0)
    : Number(donationStats?.successfulTx ?? 0);

  const handleDelete = async (id: number) => {
    const result = await showConfirmDialog(
      "Are you sure?",
      "This donation record will be permanently deleted!",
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

  const paginationPages = () => {
    if (totalPages <= 7)
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    if (currentPage <= 4) return [1, 2, 3, 4, 5, "...", totalPages];
    if (currentPage >= totalPages - 3)
      return [
        1,
        "...",
        totalPages - 4,
        totalPages - 3,
        totalPages - 2,
        totalPages - 1,
        totalPages,
      ];
    return [
      1,
      "...",
      currentPage - 1,
      currentPage,
      currentPage + 1,
      "...",
      totalPages,
    ];
  };

  return (
    <div>
      {/* ── STAT CARDS (real KPI from DB — full totals) ── */}
      <div className="grid lg:grid-cols-5 md:grid-cols-3 grid-cols-1 gap-4 mb-6 items-stretch">
        <StatCard
          label="Total Donations"
          value={realTotalDonations.toLocaleString("en-IN")}
          icon={<Gift size={20} />}
          bg="bg-blue-100"
          iconColor="text-blue-600"
        />
        <StatCard
          label="Total Funds Received"
          value={fmtCurrency(realTotalAmount)}
          icon={<IndianRupee size={20} />}
          bg="bg-green-100"
          iconColor="text-green-600"
        />
        <StatCard
          label="Total Donors"
          value={realTotalDonors.toLocaleString("en-IN")}
          icon={<Users size={20} />}
          bg="bg-purple-100"
          iconColor="text-purple-600"
        />
        <StatCard
          label="Average Donation"
          value={fmtCurrency(Math.round(realAvgDonation))}
          icon={<TrendingUp size={20} />}
          bg="bg-orange-100"
          iconColor="text-orange-600"
        />
        <StatCard
          label="Successful Transactions"
          value={realSuccessCount.toLocaleString("en-IN")}
          icon={<CheckCircle size={20} />}
          bg="bg-teal-100"
          iconColor="text-teal-600"
        />
      </div>

      {/* ── FILTER CARD ── */}
      <div className="card p-5 mb-4">
        <div className="flex flex-wrap items-center gap-3">
          {/* Search */}
          <div className="relative">
            <input
              id="donation-search"
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Donor / Receipt / Trx Ref"
              className="form-input w-full pe-10 text-sm"
            />
            {search ? (
              <button
                onClick={() => {
                  setSearch("");
                  setCurrentPage(1);
                }}
                className="absolute inset-y-0 end-3 flex items-center text-slate-400 hover:text-slate-600"
              >
                <X size={16} />
              </button>
            ) : (
              <span className="absolute inset-y-0 end-3 flex items-center text-slate-400 pointer-events-none">
                <Search size={16} />
              </span>
            )}
          </div>

          {/* Donor Filter */}
          <select
            id="filter-donor"
            value={filterDonor}
            onChange={(e) => {
              setFilterDonor(e.target.value);
              setCurrentPage(1);
            }}
            className="form-select text-sm w-[190px]"
          >
            {donorOptions.map((name) => (
              <option key={String(name)} value={String(name)}>
                {name === "All" ? "All Donors" : String(name)}
              </option>
            ))}
          </select>

          {/* Donation Type */}
          <select
            id="filter-type"
            value={filterType}
            onChange={(e) => {
              setFilterType(e.target.value);
              setCurrentPage(1);
            }}
            className="form-select text-sm w-[190px]"
          >
            {donationTypeOpts.map((v) => (
              <option key={String(v)} value={String(v)}>
                {v === "All" ? "All Types" : String(v)}
              </option>
            ))}
          </select>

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
            className="btn bg-dark/25 text-sm font-medium text-slate-900 dark:text-slate-200/70 hover:text-white hover:bg-dark/90 w-[100px]"
          >
            Reset
          </button>
        </div>
      </div>

      {/* ── TABLE CARD ── */}
      <div className="card">
        {/* actions bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-5 border-b dark:border-gray-700">
          <div className="flex flex-wrap gap-2">
            {can_add && (
              <button
                id="add-donation-btn"
                onClick={() => navigate("/apps/donations/create")}
                className="btn bg-blue-600 text-white"
              >
                <PlusCircle size={16} /> &nbsp;
                Add Donation
              </button>
            )}
          </div>
        </div>

        {/* table */}
        {loading ? (
          <div className="flex justify-center items-center p-12">
            <Preloader />
          </div>
        ) : (
          <>
            <div className="relative overflow-x-auto">
              <table className="w-full table-fixed divide-y divide-gray-200 dark:divide-gray-700 text-sm">
                <colgroup>
                  <col style={{ width: "5%" }} />
                  <col style={{ width: "10%" }} />
                  <col style={{ width: "10%" }} />
                  <col style={{ width: "20%" }} />
                  <col style={{ width: "10%" }} />
                  <col style={{ width: "10%" }} />
                  <col style={{ width: "10%" }} />
                  <col style={{ width: "10%" }} />
                  <col style={{ width: "15%" }} />
                </colgroup>
                <thead className="bg-gray-50 dark:bg-gray-800">
                  <tr>
                    <th className="px-3 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider w-10">
                      #
                    </th>
                    <th className="px-3 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider w-24">
                      Donation No
                    </th>
                    <th className="px-3 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider w-24">
                      Date
                    </th>
                    <th className="px-3 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                      Donor Name
                    </th>
                    <th className="px-3 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider w-24">
                      Type
                    </th>
                    <th className="px-3 py-3 text-right text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider w-24">
                      Amount (₹)
                    </th>
                    <th className="px-3 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider w-24">
                      Payment
                    </th>
                    <th className="px-3 py-3 text-center text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider w-24">
                      Status
                    </th>
                    <th className="px-3 py-3 text-center text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider w-20">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700 bg-white dark:bg-gray-900">
                  {paginated.length > 0 ? (
                    paginated.map((d: any, idx: number) => (
                      <tr
                        key={d.id}
                        className="hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                      >
                        <td className="px-3 py-3 text-gray-500 dark:text-gray-400">
                          {startIdx + idx + 1}
                        </td>
                        <td className="px-3 py-3">
                          {can_add ? (
                            <button
                              onClick={() =>
                                navigate(`/apps/donations/detail/${d.id}`)
                              }
                              className="text-primary hover:underline font-medium"
                            >
                              {d.receipt_no || "—"}
                            </button>
                          ) : (
                            <span className="text-gray-700 dark:text-gray-300 font-medium">
                              {d.receipt_no || "—"}
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-3 text-gray-700 dark:text-gray-300">
                          {fmtDate(d.donation_date)}
                        </td>
                        <td className="px-3 py-3 text-gray-800 dark:text-gray-200 font-medium">
                          <span className="block truncate" title={d.donor_name}>
                            {d.donor_name || "—"}
                          </span>
                        </td>
                        <td className="px-3 py-3">
                          {d.donation_type ? (
                            <span
                              className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${donationTypeColor[d.donation_type] || "bg-gray-100 text-gray-600"}`}
                            >
                              {d.donation_type}
                            </span>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="px-3 py-3 text-gray-800 dark:text-gray-200 font-medium text-right">
                          {d.amount
                            ? Number(d.amount).toLocaleString("en-IN")
                            : "—"}
                        </td>
                        <td className="px-3 py-3 text-gray-600 dark:text-gray-400">
                          {d.payment_mode || "—"}
                        </td>
                        <td className="px-3 py-3 text-center">
                          {d.payment_status ? (
                            <span
                              className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${statusColor[d.payment_status] || "bg-gray-100 text-gray-600"}`}
                            >
                              {d.payment_status}
                            </span>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              onClick={() =>
                                navigate(`/apps/donations/detail/${d.id}`)
                              }
                              title="View Details"
                              className="p-1.5 rounded-lg text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors"
                            >
                              <Eye size={15} />
                            </button>
                            <button
                              onClick={() => handleGenerateReceipt(d)}
                              title="Generate Receipt PDF"
                              className="p-1.5 rounded-lg text-primary hover:bg-primary/10 dark:hover:bg-primary/20 transition-colors"
                            >
                              <FileText size={15} />
                            </button>
                            {(d.payment_status?.toLowerCase() === "processing" || d.has_processing_payment) && (
                              <button
                                onClick={() =>
                                  navigate(`/apps/donations/edit/${d.id}`)
                                }
                                title="Edit Donation"
                                className="p-1.5 rounded-lg text-yellow-600 hover:bg-yellow-50 dark:text-yellow-500 dark:hover:bg-yellow-900/30 transition-colors"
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
                        colSpan={11}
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
              <div className="flex flex-wrap justify-between items-center px-5 py-4 gap-3">
                <span className="text-sm text-gray-500 dark:text-gray-400">
                  Showing {startIdx + 1} to{" "}
                  {Math.min(startIdx + itemsPerPage, donationsTotal)} of{" "}
                  {donationsTotal} entries
                </span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setCurrentPage(1)}
                    disabled={currentPage === 1}
                    className="btn btn-sm px-2 disabled:opacity-40"
                  >
                    <ChevronFirst size={16} />
                  </button>
                  <button
                    onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                    disabled={currentPage === 1}
                    className="btn btn-sm px-2 disabled:opacity-40"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  {paginationPages().map((p, i) =>
                    p === "..." ? (
                      <span
                        key={`ellipsis-${i}`}
                        className="px-2 text-gray-400"
                      >
                        …
                      </span>
                    ) : (
                      <button
                        key={`page-${p}`}
                        onClick={() => setCurrentPage(Number(p))}
                        className={`btn btn-sm px-3 ${currentPage === p ? "bg-primary text-white" : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300"}`}
                      >
                        {p}
                      </button>
                    ),
                  )}
                  <button
                    onClick={() =>
                      setCurrentPage(Math.min(totalPages, currentPage + 1))
                    }
                    disabled={currentPage === totalPages || totalPages === 0}
                    className="btn btn-sm px-2 disabled:opacity-40"
                  >
                    <ChevronRight size={16} />
                  </button>
                  <button
                    onClick={() => setCurrentPage(totalPages)}
                    disabled={currentPage === totalPages || totalPages === 0}
                    className="btn btn-sm px-2 disabled:opacity-40"
                  >
                    <ChevronLast size={16} />
                  </button>
                </div>
              </div>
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
