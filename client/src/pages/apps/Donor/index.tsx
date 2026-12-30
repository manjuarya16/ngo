import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageBreadcrumb, Preloader } from "../../../components";
import { useDonationStore } from "@/store/donationStore";
import {
  showConfirmDialog,
  handleSuccessResponse,
  handleErrorResponse,
} from "@/utils/swalAlert";
import useModuleAccess from "@/hooks/useModuleAccess";
import {
  Users,
  UserCheck,
  Building2,
  User,
  Search,
  X,
  PlusCircle,
  Plus,
  Eye,
  Pencil,
  Trash2,
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

const isAnonymousDonor = (donor: {
  donor_name?: string;
  is_anonymous?: boolean;
}) =>
  Boolean(donor.is_anonymous) ||
  donor.donor_name?.trim().toLowerCase() === "anonymous donor";

/* ─────────── stats cards ─────────── */
const StatCard = ({
  label,
  value,
  icon,
  bg,
  iconColor,
}: {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  bg: string;
  iconColor: string;
}) => {
  const borderMap: Record<string, string> = {
    "bg-blue-100": "border-blue-500",
    "bg-green-100": "border-green-500",
    "bg-purple-100": "border-purple-500",
    "bg-orange-100": "border-orange-500",
  };
  const bgMap: Record<string, string> = {
    "bg-blue-100": "bg-blue-100 dark:bg-blue-900/50",
    "bg-green-100": "bg-green-100 dark:bg-green-900/50",
    "bg-purple-100": "bg-purple-100 dark:bg-purple-900/50",
    "bg-orange-100": "bg-orange-100 dark:bg-orange-900/50",
  };
  return (
    <div
      className={`card border-b-4 h-full ${borderMap[bg] || "border-gray-400"}`}
    >
      <div className="p-4 h-full flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2">
          <div className="flex-1 min-w-0">
            <p className="text-gray-500 text-xs dark:text-gray-400 mb-1 truncate">
              {label}
            </p>
            <h3 className="text-xl font-bold text-gray-800 dark:text-gray-100 leading-snug break-words">
              {value}
            </h3>
          </div>
          <div
            className={`w-10 h-10 shrink-0 rounded-xl flex items-center justify-center ${bgMap[bg] || bg}`}
          >
            <span className={iconColor}>{icon}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ─────────── main component ─────────── */
const ManageDonors = () => {
  const navigate = useNavigate();
  const {
    donors,
    donorsTotal,
    donorStats,
    loading,
    dropdowns,
    fetchDonorsPaginated,
    deleteDonor,
    fetchAllDropdowns,
  } = useDonationStore();

  /* filters */
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("All");
  const [filterStatus, setFilterStatus] = useState("All");

  /* pagination */
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const { can_add, can_update, can_delete } = useModuleAccess("donor");

  useEffect(() => {
    fetchAllDropdowns();
  }, []);

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchDonorsPaginated({
        page: currentPage,
        limit: itemsPerPage,
        search,
        type: filterType,
        status: filterStatus,
      });
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [
    currentPage,
    itemsPerPage,
    search,
    filterType,
    filterStatus,
  ]);

  /* dropdown values */
  const donorTypeOpts = [
    "All",
    ...(dropdowns.donation_type || []).map((d) => d.value),
  ];
  const donorStatusOpts = ["All", "Active", "Inactive", "Under Review"];

  /* pagination */
  const totalPages = Math.ceil(donorsTotal / itemsPerPage);
  const startIdx = (currentPage - 1) * itemsPerPage;
  const paginated = donors || [];

  /* stats - from backend global counts, don't change on pagination */
  const totalDonors = donorStats?.totalDonors ?? donorsTotal;
  const activeDonors = donorStats?.activeDonors ?? 0;
  const csrDonors = donorStats?.csrDonors ?? 0;
  const individualDonors = donorStats?.individualDonors ?? 0;

  const handleDelete = async (id: number) => {
    const result = await showConfirmDialog(
      "Are you sure?",
      "Deleting this donor will permanently remove their profile and all associated donations, payments, and pledges!",
    );
    if (result.isConfirmed) {
      try {
        await deleteDonor(id);
        handleSuccessResponse("Donor", "deleted", null);
      } catch (error) {
        handleErrorResponse("Donor", "delete", error);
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
      {/* ── STAT CARDS ── */}
      <div className="grid lg:grid-cols-4 md:grid-cols-2 grid-cols-1 gap-4 mb-6 items-stretch">
        <StatCard
          label="Total Donors"
          value={totalDonors.toLocaleString()}
          icon={<Users size={20} />}
          bg="bg-blue-100"
          iconColor="text-blue-600"
        />
        <StatCard
          label="Active Donors"
          value={activeDonors.toLocaleString()}
          icon={<UserCheck size={20} />}
          bg="bg-green-100"
          iconColor="text-green-600"
        />
        <StatCard
          label="CSR Corporate Donors"
          value={csrDonors.toLocaleString()}
          icon={<Building2 size={20} />}
          bg="bg-purple-100"
          iconColor="text-purple-600"
        />
        <StatCard
          label="Individual Donors"
          value={individualDonors.toLocaleString()}
          icon={<User size={20} />}
          bg="bg-orange-100"
          iconColor="text-orange-600"
        />
      </div>

      {/* ── FILTER CARD ── */}
      <div className="card p-5 mb-4">
        <div className="flex flex-wrap items-center gap-3">
          {/* Search */}
          <div className="relative">
            <input
              id="donor-search"
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Code / Name / Email / Mobile"
              className="form-input w-full pe-10 text-sm placeholder:transition-opacity focus:placeholder:opacity-40"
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

          {/* Donor Type */}
          <select
            id="filter-type"
            value={filterType}
            onChange={(e) => {
              setFilterType(e.target.value);
              setCurrentPage(1);
            }}
            className="form-select text-sm w-[190px]"
          >
            {donorTypeOpts.map((v) => (
              <option key={String(v)} value={String(v)}>
                {v === "All" ? "All Donor Types" : String(v)}
              </option>
            ))}
          </select>

          {/* Status */}
          <select
            id="filter-status"
            value={filterStatus}
            onChange={(e) => {
              setFilterStatus(e.target.value);
              setCurrentPage(1);
            }}
            className="form-select text-sm w-[190px]"
          >
            {donorStatusOpts.map((v) => (
              <option key={String(v)} value={String(v)}>
                {v === "All" ? "All Status" : String(v)}
              </option>
            ))}
          </select>

          {/* Reset Button */}
          <button
            type="button"
            onClick={() => {
              setSearch("");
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
                id="add-donor-btn"
                onClick={() => navigate("/apps/donor/create")}
                className="btn bg-blue-600 text-white"
              >
                <PlusCircle size={16} /> &nbsp;
                Add Donor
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
            {/* ── MOBILE CARD VIEW ── */}
            <div className="md:hidden divide-y divide-gray-100 dark:divide-gray-700">
              {paginated.length > 0 ? (
                paginated.map((d: any, idx: number) => (
                  <div key={d.id} className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <button
                          onClick={() => navigate(`/apps/donor/detail/${d.id}`)}
                          className="text-sm font-semibold text-primary hover:underline"
                        >
                          {d.donor_code || "—"}
                        </button>
                        <p className="text-sm font-medium text-gray-800 dark:text-gray-200 truncate">
                          {d.donor_name || "—"}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 inline-block px-2 py-0.5 rounded-full text-xs font-medium ${
                          String(d.status).toLowerCase() === "active"
                            ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                            : "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400"
                        }`}
                      >
                        {d.status || "—"}
                      </span>
                    </div>

                    <div className="mt-2 space-y-1 text-sm text-gray-600 dark:text-gray-400">
                      <p className="truncate">
                        <span className="text-gray-400 dark:text-gray-500">
                          Email:{" "}
                        </span>
                        {d.email || "—"}
                      </p>
                      <p>
                        <span className="text-gray-400 dark:text-gray-500">
                          Mobile:{" "}
                        </span>
                        {d.mobile || "—"}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {d.donor_type && (
                          <span className="inline-block px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
                            {d.donor_type}
                          </span>
                        )}
                        {d.donor_category && (
                          <span className="inline-block px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400">
                            {d.donor_category}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="mt-3 flex items-center gap-1.5">
                      {can_add && (
                        <button
                          onClick={() =>
                            navigate("/apps/donations/create", {
                              state: {
                                donorId: d.id,
                                donorName: d.donor_name,
                                organization: d.organization || "",
                              },
                            })
                          }
                          className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold rounded-md bg-purple-50 text-purple-700 border border-purple-200 hover:bg-purple-100"
                          title="Add Donation"
                        >
                          <Plus size={14} />
                          Donation
                        </button>
                      )}
                      <button
                        onClick={() => navigate(`/apps/donor/detail/${d.id}`)}
                        title="View Details"
                        className="p-1.5 rounded-lg text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/30"
                      >
                        <Eye size={15} />
                      </button>
                      {can_update && !isAnonymousDonor(d) && (
                        <button
                          onClick={() => navigate(`/apps/donor/edit/${d.id}`)}
                          title="Edit Donor"
                          className="p-1.5 rounded-lg text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/30"
                        >
                          <Pencil size={15} />
                        </button>
                      )}
                      {can_delete && !isAnonymousDonor(d) && (
                        <button
                          onClick={() => handleDelete(d.id)}
                          title="Delete Donor"
                          className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30"
                        >
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-12 text-center text-gray-400 dark:text-gray-500">
                  <Users size={40} className="mx-auto mb-2 opacity-40" />
                  No donor records found
                </div>
              )}
            </div>

            {/* ── DESKTOP TABLE VIEW ── */}
            <div className="hidden md:block relative overflow-x-auto">
              <table className="w-full table-fixed divide-y divide-gray-200 dark:divide-gray-700 text-sm">
                <colgroup>
                  <col style={{ width: "4%" }} />
                  <col style={{ width: "9%" }} />
                  <col style={{ width: "18%" }} />
                  <col style={{ width: "18%" }} />
                  <col style={{ width: "11%" }} />
                  <col style={{ width: "10%" }} />
                  <col style={{ width: "10%" }} />
                  <col style={{ width: "9%" }} />
                  <col style={{ width: "11%" }} />
                </colgroup>
                <thead className="bg-gray-50 dark:bg-gray-800">
                  <tr>
                    <th className="px-3 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider w-10">
                      #
                    </th>
                    <th className="px-3 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider w-24">
                      Code
                    </th>
                    <th className="px-3 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                      Donor Name
                    </th>
                    <th className="px-3 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                      Email
                    </th>
                    <th className="px-3 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider w-28">
                      Mobile
                    </th>
                    <th className="px-3 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider w-28">
                      Type
                    </th>
                    <th className="px-3 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider w-28">
                      Category
                    </th>
                    <th className="px-3 py-3 text-center text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider w-24">
                      Status
                    </th>
                    <th className="px-3 py-3 text-center text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider w-28">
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
                        <td className="px-3 py-3 font-semibold text-primary">
                          <button
                            onClick={() =>
                              navigate(`/apps/donor/detail/${d.id}`)
                            }
                            className="hover:underline text-left"
                          >
                            {d.donor_code || "—"}
                          </button>
                        </td>
                        <td className="px-3 py-3 text-gray-800 dark:text-gray-200 font-medium">
                          <span className="block truncate" title={d.donor_name}>
                            {d.donor_name || "—"}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-gray-600 dark:text-gray-400">
                          <span className="block truncate" title={d.email}>
                            {d.email || "—"}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-gray-600 dark:text-gray-400">
                          {d.mobile || "—"}
                        </td>
                        <td className="px-3 py-3">
                          {d.donor_type ? (
                            <span className="inline-block px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
                              {d.donor_type}
                            </span>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="px-3 py-3 text-gray-600 dark:text-gray-400">
                          {d.donor_category || "—"}
                        </td>
                        <td className="px-3 py-3 text-center">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${
                              String(d.status).toLowerCase() === "active"
                                ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                                : "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400"
                            }`}
                          >
                            {d.status || "—"}
                          </span>
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex items-center justify-center gap-1">
                            {can_add && (
                              <button
                                onClick={() =>
                                  navigate("/apps/donations/create", {
                                    state: {
                                      donorId: d.id,
                                      donorName: d.donor_name,
                                      organization: d.organization || "",
                                    },
                                  })
                                }
                                className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold rounded-md bg-purple-50 text-purple-700 border border-purple-200 hover:bg-purple-100 hover:border-purple-300 transition-all"
                                title="Add Donation"
                              >
                                <Plus size={14} />
                              </button>
                            )}
                            <button
                              onClick={() =>
                                navigate(`/apps/donor/detail/${d.id}`)
                              }
                              title="View Details"
                              className="p-1.5 rounded-lg text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors"
                            >
                              <Eye size={15} />
                            </button>
                            {can_update && !isAnonymousDonor(d) && (
                              <button
                                onClick={() =>
                                  navigate(`/apps/donor/edit/${d.id}`)
                                }
                                title="Edit Donor"
                                className="p-1.5 rounded-lg text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/30 transition-colors"
                              >
                                <Pencil size={15} />
                              </button>
                            )}
                            {can_delete && !isAnonymousDonor(d) && (
                              <button
                                onClick={() => handleDelete(d.id)}
                                title="Delete Donor"
                                className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors"
                              >
                                <Trash2 size={15} />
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
                        <Users size={40} className="mx-auto mb-2 opacity-40" />
                        No donor records found
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* pagination */}
            {donorsTotal > 0 && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 py-4 px-6 bg-gray-50 dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 rounded-b-xl">
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Showing{" "}
                  <span className="font-medium text-gray-900 dark:text-gray-100">
                    {donorsTotal === 0 ? 0 : startIdx + 1}
                  </span>{" "}
                  to{" "}
                  <span className="font-medium text-gray-900 dark:text-gray-100">
                    {Math.min(startIdx + itemsPerPage, donorsTotal)}
                  </span>{" "}
                  of{" "}
                  <span className="font-medium text-gray-900 dark:text-gray-100">
                    {donorsTotal}
                  </span>{" "}
                  results
                </p>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setCurrentPage(1)}
                    disabled={currentPage === 1}
                    className="btn btn-sm px-2 disabled:opacity-40"
                  >
                    <i className="mgc_arrow_left_double_line" />
                  </button>
                  <button
                    onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                    disabled={currentPage === 1}
                    className="btn btn-sm px-2 disabled:opacity-40"
                  >
                    <i className="mgc_arrow_left_line" />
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
                    <i className="mgc_arrow_right_line" />
                  </button>
                  <button
                    onClick={() => setCurrentPage(totalPages)}
                    disabled={currentPage === totalPages || totalPages === 0}
                    className="btn btn-sm px-2 disabled:opacity-40"
                  >
                    <i className="mgc_arrow_right_double_line" />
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

const DonorsApp = () => (
  <>
    <PageBreadcrumb
      title="Donor Management"
      name="All Donors"
      breadCrumbItems={["Home", "Donors", "All Donors"]}
    />
    <div className="mt-6">
      <ManageDonors />
    </div>
  </>
);

export default DonorsApp;
