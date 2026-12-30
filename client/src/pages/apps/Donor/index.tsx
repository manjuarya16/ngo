import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageBreadcrumb, PaginationControls, Preloader } from "../../../components";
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
  Plus,
  Eye,
  Pencil,
  Trash2,
} from "lucide-react";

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
}) => {
  return (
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

  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("All");
  const [filterCategory, setFilterCategory] = useState("All");
  const [filterStatus, setFilterStatus] = useState("All");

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
        category: filterCategory,
        status: filterStatus,
      });
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [
    currentPage,
    itemsPerPage,
    search,
    filterType,
    filterCategory,
    filterStatus,
  ]);

  const donorTypeOpts = [
    "All",
    ...(dropdowns.donation_type || []).map((d) => d.value),
  ];
  const donorCategoryOpts = [
    "All",
    "Existing Donor",
    "New Donor",
    "Walk-in Donor",
  ];
  const donorStatusOpts = ["All", "Active", "Inactive", "Under Review"];

  const totalPages = Math.ceil(donorsTotal / itemsPerPage);
  const startIdx = (currentPage - 1) * itemsPerPage;
  const paginated = donors || [];

  const totalDonors = donorStats?.totalDonors ?? donorsTotal;
  const activeDonors = donorStats?.activeDonors ?? 0;
  const csrDonors = donorStats?.csrDonors ?? 0;
  const individualDonors = donorStats?.individualDonors ?? 0;

  const handleDelete = async (id: number) => {
    const result = await showConfirmDialog(
      "Delete Donor?",
      "Are you sure you want to delete this donor? This action cannot be undone.",
    );
    if (!result.isConfirmed) return;
    try {
      await deleteDonor(id);
      handleSuccessResponse("Donor", "deleted", null);
      fetchDonorsPaginated({
        page: currentPage,
        limit: itemsPerPage,
        search,
        type: filterType,
        category: filterCategory,
        status: filterStatus,
      });
    } catch (err) {
      handleErrorResponse("Donor", "delete", err);
    }
  };

  return (
    <div className="space-y-6">
      {/* ── STATS CARDS ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          label="Total Donors"
          value={totalDonors.toLocaleString()}
          icon={<Users className="w-7 h-7" />}
          borderColor="border-blue-500 dark:border-blue-400"
          iconBg="bg-blue-100 dark:bg-blue-900/50"
          iconColor="text-blue-600 dark:text-blue-400"
        />
        <StatCard
          label="Active Donors"
          value={activeDonors.toLocaleString()}
          icon={<UserCheck className="w-7 h-7" />}
          borderColor="border-emerald-500 dark:border-emerald-400"
          iconBg="bg-emerald-100 dark:bg-emerald-900/50"
          iconColor="text-emerald-600 dark:text-emerald-400"
        />
        <StatCard
          label="CSR Corporate Donors"
          value={csrDonors.toLocaleString()}
          icon={<Building2 className="w-7 h-7" />}
          borderColor="border-purple-500 dark:border-purple-400"
          iconBg="bg-purple-100 dark:bg-purple-900/50"
          iconColor="text-purple-600 dark:text-purple-400"
        />
        <StatCard
          label="Individual Donors"
          value={individualDonors.toLocaleString()}
          icon={<User className="w-7 h-7" />}
          borderColor="border-amber-500 dark:border-amber-400"
          iconBg="bg-amber-100 dark:bg-amber-900/50"
          iconColor="text-amber-600 dark:text-amber-400"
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
                  id="add-donor-btn"
                  onClick={() => navigate("/apps/donor/create")}
                  className="btn btn-primary"
                >
                  <i className="mgc_add_line text-base" />
                  <span>Add Donor</span>
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 flex-1 justify-end">
              <div className="relative min-w-[200px] max-w-xs">
                <i className="mgc_search_line absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm pointer-events-none" />
                <input
                  id="donor-search"
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Code, name, email, phone..."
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

              {/* Donor Type */}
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
                  {donorTypeOpts.map((v) => (
                    <option key={String(v)} value={String(v)}>
                      {v === "All" ? "All Types" : String(v)}
                    </option>
                  ))}
                </select>
              </div>

              {/* Donor Category */}
              <div className="relative min-w-[140px]">
                <select
                  id="filter-category"
                  value={filterCategory}
                  onChange={(e) => {
                    setFilterCategory(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="form-select text-xs h-9 w-full rounded-lg"
                >
                  {donorCategoryOpts.map((v) => (
                    <option key={String(v)} value={String(v)}>
                      {v === "All" ? "All Categories" : String(v)}
                    </option>
                  ))}
                </select>
              </div>

              {/* Status */}
              <div className="relative min-w-[130px]">
                <select
                  id="filter-status"
                  value={filterStatus}
                  onChange={(e) => {
                    setFilterStatus(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="form-select text-xs h-9 w-full rounded-lg"
                >
                  {donorStatusOpts.map((v) => (
                    <option key={String(v)} value={String(v)}>
                      {v === "All" ? "All Status" : String(v)}
                    </option>
                  ))}
                </select>
              </div>

              {/* Reset Button */}
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setFilterType("All");
                  setFilterCategory("All");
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
              <span className="text-xs font-medium">Loading donors...</span>
            </div>
          </div>
        ) : (
          <>
            {/* ── MOBILE CARD VIEW ── */}
            <div className="md:hidden divide-y divide-gray-100 dark:divide-gray-700">
              {paginated.length > 0 ? (
                paginated.map((d: any) => (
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
                      <button
                        onClick={() => navigate(`/apps/donor/detail/${d.id}`)}
                        title="View Details"
                        className="p-1.5 rounded-lg text-gray-400 hover:text-primary hover:bg-gray-100 dark:hover:bg-gray-700"
                      >
                        <Eye size={15} />
                      </button>
                      {can_update && (
                        <button
                          onClick={() => navigate(`/apps/donor/edit/${d.id}`)}
                          title="Edit Donor"
                          className="p-1.5 rounded-lg text-gray-400 hover:text-amber-600 hover:bg-gray-100 dark:hover:bg-gray-700"
                        >
                          <Pencil size={15} />
                        </button>
                      )}
                      {can_delete && (
                        <button
                          onClick={() => handleDelete(d.id)}
                          title="Delete Donor"
                          className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-gray-100 dark:hover:bg-gray-700"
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
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50/75 dark:bg-gray-900/50 border-b border-gray-200/80 dark:border-gray-700">
                  <tr>
                    <th className="py-3.5 ps-6 pe-3 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 w-12">
                      #
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                      Code
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                      Donor Name
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                      Email
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                      Mobile
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                      Type
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                      Category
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
                            onClick={() => navigate(`/apps/donor/detail/${d.id}`)}
                            className="font-mono text-xs font-medium px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-700 text-primary hover:underline"
                          >
                            {d.donor_code || "—"}
                          </button>
                        </td>
                        <td className="px-4 py-3.5 font-medium text-gray-900 dark:text-gray-100">
                          {d.donor_name || "—"}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-gray-500 dark:text-gray-400">
                          {d.email || "—"}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-gray-500 dark:text-gray-400 font-mono">
                          {d.mobile || "—"}
                        </td>
                        <td className="px-4 py-3.5 text-xs">
                          {d.donor_type ? (
                            <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
                              {d.donor_type}
                            </span>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-gray-600 dark:text-gray-400">
                          {d.donor_category || "—"}
                        </td>
                        <td className="px-4 py-3.5 text-xs">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              String(d.status).toLowerCase() === "active"
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300"
                                : "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300"
                            }`}
                          >
                            {d.status || "—"}
                          </span>
                        </td>
                        <td className="px-6 py-3.5 text-right">
                          <div className="flex items-center justify-end gap-1">
                            {can_add && (
                              <button
                                type="button"
                                onClick={() =>
                                  navigate("/apps/donations/create", {
                                    state: {
                                      donorId: d.id,
                                      donorName: d.donor_name,
                                      organization: d.organization || "",
                                    },
                                  })
                                }
                                className="p-1.5 rounded-lg text-gray-400 hover:text-purple-600 hover:bg-gray-100 dark:hover:bg-gray-700 transition"
                                title="Add Donation"
                              >
                                <Plus size={15} />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                navigate(`/apps/donor/detail/${d.id}`)
                              }
                              title="View Details"
                              className="p-1.5 rounded-lg text-gray-400 hover:text-primary hover:bg-gray-100 dark:hover:bg-gray-700 transition"
                            >
                              <Eye size={15} />
                            </button>
                            {can_update && (
                              <button
                                type="button"
                                onClick={() =>
                                  navigate(`/apps/donor/edit/${d.id}`)
                                }
                                title="Edit Donor"
                                className="p-1.5 rounded-lg text-gray-400 hover:text-amber-600 hover:bg-gray-100 dark:hover:bg-gray-700 transition"
                              >
                                <Pencil size={15} />
                              </button>
                            )}
                            {can_delete && (
                              <button
                                type="button"
                                onClick={() => handleDelete(d.id)}
                                title="Delete Donor"
                                className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-gray-100 dark:hover:bg-gray-700 transition"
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
              <PaginationControls
                currentPage={currentPage}
                totalPages={totalPages}
                startIndex={startIdx}
                totalItems={donorsTotal}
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
