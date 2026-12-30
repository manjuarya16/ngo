import { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { PageBreadcrumb, Preloader } from "../../../../components";
import { useDonationStore } from "@/store/donationStore";
import { useProjectManagementStore } from "@/store/projectManagementStore";
import { handleErrorResponse } from "@/utils/swalAlert";

type ActiveProjectTab = "stockIn" | "stockOut" | "ledger" | "funds";

const fmt = (val: unknown) => {
  const n = Number(val);
  return Number.isFinite(n)
    ? `₹${n.toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`
    : "—";
};

const fmtNumber = (value: unknown) =>
  Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });

const fmtDate = (val?: string | null) => {
  if (!val) return "—";
  try {
    return new Date(val).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return val;
  }
};

const inventoryKey = (row: {
  donation_item_id?: number | string;
  item_name?: string;
  item_kind?: string;
  unit?: string;
}) =>
  row.donation_item_id
    ? `donation-${row.donation_item_id}`
    : `item-${String(row.item_name || "").toLowerCase()}-${String(
        row.item_kind || "",
      ).toLowerCase()}-${String(row.unit || "").toLowerCase()}`;

const Field = ({ label, value }: { label: string; value?: string | null }) => (
  <div>
    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-0.5">
      {label}
    </p>
    <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
      {value || "—"}
    </p>
  </div>
);

const Badge = ({ text, color }: { text?: string | null; color?: string }) => (
  <span
    className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-medium ${color || "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300"}`}
  >
    {text || "—"}
  </span>
);

const statusColor = (s?: string | null) => {
  const v = String(s || "").toLowerCase();
  if (v === "received" || v === "success") return "bg-green-100 text-green-700";
  if (v === "pending") return "bg-yellow-100 text-yellow-700";
  if (v === "failed") return "bg-red-100 text-red-700";
  return "bg-slate-100 text-slate-600";
};

const isInKind = (category?: string | null) =>
  String(category || "")
    .toLowerCase()
    .includes("kind");

const SectionCard = ({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) => (
  <div className="card p-6 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm">
    <div className="mb-4">
      <h3 className="text-base font-bold text-slate-900 dark:text-white">
        {title}
      </h3>
      {subtitle && <p className="text-sm text-slate-500 mt-0.5">{subtitle}</p>}
    </div>
    {children}
  </div>
);

const DonationsDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { getDonationById } = useDonationStore();
  const { projectInventory, fetchProjectInventory, loading: projectLoading } =
    useProjectManagementStore();

  const [donation, setDonation] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeProjectTab, setActiveProjectTab] =
    useState<ActiveProjectTab>("stockIn");

  useEffect(() => {
    if (!id) return;
    void (async () => {
      try {
        setLoading(true);
        const data: any = await getDonationById(id);
        setDonation(data);
        const projId =
          data?.restricted_project_id ||
          data?.project_details?.project_id ||
          data?.donations?.[0]?.restricted_project_id;
        if (projId) {
          void fetchProjectInventory(projId);
        }
      } catch (err) {
        handleErrorResponse("Donation Details", "fetch", err);
      } finally {
        setLoading(false);
      }
    })();
  }, [id, getDonationById, fetchProjectInventory]);

  // Project inventory records
  const stockInRows = projectInventory?.stockIn || [];
  const stockOutRows = projectInventory?.stockOut || [];
  const ledgerRows = useMemo(
    () => projectInventory?.ledger || [...stockInRows, ...stockOutRows],
    [projectInventory?.ledger, stockInRows, stockOutRows],
  );
  const fundRows = projectInventory?.funds || [];

  const currentQtyByItem = useMemo(() => {
    const totals = new Map<string, number>();
    ledgerRows.forEach((row) => {
      const qty = Number(row.quantity || 0);
      const signedQty = row.txn_type === "OUT" ? -qty : qty;
      const key = inventoryKey(row);
      totals.set(key, (totals.get(key) || 0) + signedQty);
    });
    return totals;
  }, [ledgerRows]);

  const ledgerRowsWithBalance = useMemo(() => {
    const balances = new Map<string, number>();
    const ascendingRows = [...ledgerRows].sort(
      (a, b) =>
        new Date(a.txn_date || "").getTime() -
          new Date(b.txn_date || "").getTime() || Number(a.id) - Number(b.id),
    );

    const rowsWithBalance = ascendingRows.map((row) => {
      const key = inventoryKey(row);
      const signedQty =
        row.txn_type === "OUT"
          ? -Number(row.quantity || 0)
          : Number(row.quantity || 0);
      const balanceAfter = (balances.get(key) || 0) + signedQty;
      balances.set(key, balanceAfter);
      return { ...row, balance_after: balanceAfter };
    });

    return rowsWithBalance.sort(
      (a, b) =>
        new Date(b.txn_date || "").getTime() -
          new Date(a.txn_date || "").getTime() || Number(b.id) - Number(a.id),
    );
  }, [ledgerRows]);

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary" />
      </div>
    );
  }

  if (!donation) {
    return (
      <div className="card p-6 text-center text-slate-500">
        Donation record not found.
      </div>
    );
  }

  const donations: any[] = donation.donations || [];
  const items: any[] = donation.donation_items || [];
  const payments: any[] = (donation.payment_transactions || []).filter(
    (p: any) => p.amount != null && Number(p.amount) > 0,
  );
  const receipts: any[] = donation.receipts || [];

  // Determine the primary donation row
  const primary = donations[0] || {};
  const category =
    primary.donation_category || donation.donation_category || "";
  const inkind = isInKind(category);

  // Monetary total from payment_transactions (only count Received/Success)
  const monetaryTotal = payments
    .filter((p: any) => {
      const status = (p.payment_status || "").toLowerCase();
      return status !== "processing" && status !== "failed";
    })
    .reduce((s: number, p: any) => s + Number(p.amount || 0), 0);

  // In-kind total qty
  const inkindTotal = items.reduce(
    (s: number, i: any) => s + Number(i.quantity || 0),
    0,
  );

  // Determine if project-specific
  const isProjSpecific = Boolean(
    donation.is_project_specific ||
      primary.is_project_specific ||
      donation.restricted_project_id ||
      primary.restricted_project_id ||
      donation.project_details ||
      donation.project_linked,
  );
  const projDetails = donation.project_details || {};
  const linkedProjName =
    projDetails.project_name ||
    donation.restricted_project_name ||
    donation.project_linked ||
    primary.restricted_project_name ||
    primary.project_linked ||
    "";

  const availableForRow = (row: {
    donation_item_id?: number | string;
    item_name?: string;
    item_kind?: string;
    unit?: string;
  }) => Math.max(0, currentQtyByItem.get(inventoryKey(row)) || 0);

  const fundSummary = projectInventory?.fundSummary || {
    total_received: 0,
    total_spent: 0,
    reserved_utilized: 0,
    general_fund_used: 0,
    balance: 0,
  };

  return (
    <div>
      <PageBreadcrumb
        title="Donation Detail"
        name="Donation Detail"
        breadCrumbItems={["Apps", "Donations", "Detail"]}
      />

      <div className="mt-6 space-y-5">
        {/* ── Header ── */}
        <div className="card p-6 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm">
          <div className="flex flex-wrap justify-between items-start gap-4">
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  Receipt #{donation.receipt_no || primary.donation_number || "—"}
                </h2>
                {isProjSpecific && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                    <i className="mgc_projector_2_line" /> Project-Specific
                  </span>
                )}
              </div>
              <p className="text-sm text-slate-500 mt-1">
                Donation Date:{" "}
                {fmtDate(primary.donation_date || donation.donation_date)}
              </p>
            </div>
            <div className="flex gap-2">
              {/* Only allow editing when donation is still in Processing state */}
              {((primary.status || donation.payment_status || "").toLowerCase() ===
                "processing" ||
                (payments || []).some(
                  (p: any) =>
                    p.payment_status?.toLowerCase() === "processing",
                )) && (
                <button
                  onClick={() => navigate(`/apps/donations/edit/${id}`)}
                  className="btn btn-sm bg-primary/10 text-primary hover:bg-primary hover:text-white flex items-center gap-1.5"
                >
                  <i className="mgc_edit_line" /> Edit
                </button>
              )}
              <button
                onClick={() => navigate("/apps/donations")}
                className="btn btn-sm bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-200"
              >
                Back to List
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-5 mt-5 pt-5 border-t border-slate-100 dark:border-slate-700">
            <Field label="Donor Name" value={donation.donor_name} />
            <Field label="Organization" value={donation.organization} />
            <Field label="Donation Category" value={category} />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-0.5">
                Payment Status
              </p>
              <Badge
                text={primary.status || donation.payment_status}
                color={statusColor(primary.status || donation.payment_status)}
              />
            </div>
            <Field
              label="Donation Type"
              value={primary.donation_type || donation.donation_type}
            />
            <Field
              label="Financial Year"
              value={primary.financial_year || donation.financial_year}
            />
            <Field
              label="Purpose"
              value={primary.purpose || donation.purpose}
            />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-0.5">
                Donation Scope
              </p>
              {isProjSpecific ? (
                <span className="inline-flex items-center gap-1 text-sm font-semibold text-purple-700 dark:text-purple-300">
                  <i className="mgc_projector_2_line text-purple-500" />
                  {linkedProjName || "Project Linked"}
                </span>
              ) : (
                <span className="text-sm font-medium text-slate-500">
                  General / Unrestricted
                </span>
              )}
            </div>
          </div>
        </div>

        {/* ── Project Details & Embedded Stock & Funds (When Project-Specific) ── */}
        {isProjSpecific && (
          <div className="card p-6 bg-white dark:bg-slate-800 border border-purple-200 dark:border-purple-900/50 shadow-sm rounded-xl space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-purple-100 dark:border-purple-900/30">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-purple-100 dark:bg-purple-900/50 flex items-center justify-center text-purple-600 dark:text-purple-300 shadow-sm">
                  <i className="mgc_projector_2_line text-2xl" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                      {linkedProjName || "Project-Restricted Contribution"}
                    </h3>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-100 text-purple-700 dark:bg-purple-900/50 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                      Project-Specific
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Real-time project inventory, stock movements, and fund balance for this project.
                  </p>
                </div>
              </div>

              {projDetails.project_code && (
                <span className="text-xs font-mono font-semibold px-3 py-1 bg-slate-100 dark:bg-slate-700 rounded-lg text-slate-700 dark:text-slate-300">
                  {projDetails.project_code}
                </span>
              )}
            </div>

            {/* Project Quick Overview */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4 bg-slate-50 dark:bg-slate-900/50 p-4 rounded-xl border border-slate-100 dark:border-slate-800">
              <Field label="Project Name" value={linkedProjName} />
              <Field label="Project Code" value={projDetails.project_code || "—"} />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-0.5">
                  Status
                </p>
                <Badge
                  text={
                    projDetails.project_status
                      ? projDetails.project_status.charAt(0).toUpperCase() +
                        projDetails.project_status.slice(1)
                      : "Active"
                  }
                  color="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300"
                />
              </div>
              <Field
                label="Location / State"
                value={
                  [
                    projDetails.location,
                    projDetails.district,
                    projDetails.state,
                  ]
                    .filter(Boolean)
                    .join(", ") || "—"
                }
              />
              <Field
                label="Project Budget"
                value={projDetails.budget ? fmt(projDetails.budget) : "—"}
              />
            </div>

            {/* Project Stock & Funds KPI Summary Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="card p-4 border-l-4 border-green-500 bg-green-50/40 dark:bg-green-900/10 border border-slate-200 dark:border-slate-700">
                <p className="text-xs font-semibold uppercase text-green-700 dark:text-green-400 mb-1">
                  Restricted Stock In
                </p>
                <p className="text-2xl font-bold text-green-800 dark:text-green-300">
                  {stockInRows.length} item(s)
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Total {stockInRows.reduce((s, r) => s + Number(r.quantity || 0), 0)} units received
                </p>
              </div>

              <div className="card p-4 border-l-4 border-rose-500 bg-rose-50/40 dark:bg-rose-900/10 border border-slate-200 dark:border-slate-700">
                <p className="text-xs font-semibold uppercase text-rose-700 dark:text-rose-400 mb-1">
                  Stock Out / Issued
                </p>
                <p className="text-2xl font-bold text-rose-800 dark:text-rose-300">
                  {stockOutRows.length} item(s)
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Total {stockOutRows.reduce((s, r) => s + Number(r.quantity || 0), 0)} units issued
                </p>
              </div>

              <div className="card p-4 border-l-4 border-amber-500 bg-amber-50/40 dark:bg-amber-900/10 border border-slate-200 dark:border-slate-700">
                <p className="text-xs font-semibold uppercase text-amber-700 dark:text-amber-400 mb-1">
                  Project Funds Balance
                </p>
                <p className="text-2xl font-bold text-amber-800 dark:text-amber-300">
                  {fmt(fundSummary.balance)}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Received: {fmt(fundSummary.total_received)}
                </p>
              </div>

              <div className="card p-4 border-l-4 border-blue-500 bg-blue-50/40 dark:bg-blue-900/10 border border-slate-200 dark:border-slate-700">
                <p className="text-xs font-semibold uppercase text-blue-700 dark:text-blue-400 mb-1">
                  Reserved Funds Used
                </p>
                <p className="text-2xl font-bold text-blue-800 dark:text-blue-300">
                  {fmt(fundSummary.reserved_utilized || fundSummary.total_spent)}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  General fund used: {fmt(fundSummary.general_fund_used)}
                </p>
              </div>
            </div>

            {/* Embedded Stock & Funds Tab Controls */}
            <div>
              <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-700 pb-3">
                {[
                  {
                    key: "stockIn",
                    label: "Stock In",
                    icon: "mgc_arrow_down_circle_line",
                    count: stockInRows.length,
                  },
                  {
                    key: "stockOut",
                    label: "Stock Out",
                    icon: "mgc_arrow_up_circle_line",
                    count: stockOutRows.length,
                  },
                  {
                    key: "ledger",
                    label: "Inventory Ledger",
                    icon: "mgc_file_check_line",
                    count: ledgerRows.length,
                  },
                  {
                    key: "funds",
                    label: "Project Funds",
                    icon: "mgc_bank_line",
                    count: fundRows.length,
                  },
                ].map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setActiveProjectTab(t.key as ActiveProjectTab)}
                    className={`btn btn-sm text-xs font-semibold flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all ${
                      activeProjectTab === t.key
                        ? "bg-purple-600 text-white shadow-sm"
                        : "bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-600"
                    }`}
                  >
                    <i className={`${t.icon} text-sm`} />
                    <span>{t.label}</span>
                    <span
                      className={`ml-1 px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                        activeProjectTab === t.key
                          ? "bg-purple-800 text-white"
                          : "bg-slate-200 dark:bg-slate-600 text-slate-700 dark:text-slate-300"
                      }`}
                    >
                      {t.count}
                    </span>
                  </button>
                ))}
              </div>

              {/* Embedded Tab Table Content */}
              <div className="mt-4">
                {projectLoading && !projectInventory ? (
                  <div className="flex justify-center items-center h-48">
                    <Preloader />
                  </div>
                ) : (
                  <>
                    {/* ── Tab: Stock In ── */}
                    {activeProjectTab === "stockIn" && (
                      <div className="overflow-x-auto border border-slate-200 dark:border-slate-700 rounded-lg">
                        <table className="w-full text-sm">
                          <thead className="bg-slate-50 dark:bg-slate-900 text-xs uppercase text-slate-500 dark:text-slate-400">
                            <tr>
                              {[
                                "Date",
                                "Item Name",
                                "Category / Type",
                                "Quantity",
                                "Available Balance",
                                "Donor Name",
                                "Reference No",
                              ].map((h) => (
                                <th
                                  key={h}
                                  className="px-3 py-2.5 text-left font-semibold whitespace-nowrap"
                                >
                                  {h}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                            {stockInRows.length > 0 ? (
                              stockInRows.map((row) => (
                                <tr
                                  key={row.id}
                                  className="hover:bg-slate-50 dark:hover:bg-slate-700/40"
                                >
                                  <td className="px-3 py-2.5 whitespace-nowrap">
                                    {fmtDate(row.txn_date)}
                                  </td>
                                  <td className="px-3 py-2.5 font-medium text-slate-900 dark:text-white">
                                    <span className="flex items-center gap-1.5">
                                      <i className="mgc_package_line text-green-500" />
                                      {row.item_name || "—"}
                                    </span>
                                  </td>
                                  <td className="px-3 py-2.5 text-slate-500 whitespace-nowrap">
                                    {row.item_kind || "Consumable"}
                                  </td>
                                  <td className="px-3 py-2.5 font-semibold text-green-700 dark:text-green-400 whitespace-nowrap">
                                    +{fmtNumber(row.quantity)} {row.unit || ""}
                                  </td>
                                  <td className="px-3 py-2.5 font-bold text-slate-800 dark:text-slate-100 whitespace-nowrap">
                                    {fmtNumber(availableForRow(row))} {row.unit || ""}
                                  </td>
                                  <td className="px-3 py-2.5 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                                    {row.donor_name || "—"}
                                  </td>
                                  <td className="px-3 py-2.5 text-slate-500 text-xs whitespace-nowrap font-mono">
                                    {row.reference_no || "—"}
                                  </td>
                                </tr>
                              ))
                            ) : (
                              <tr>
                                <td
                                  colSpan={7}
                                  className="py-8 text-center text-slate-400"
                                >
                                  No project-specific stock in items found.
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {/* ── Tab: Stock Out ── */}
                    {activeProjectTab === "stockOut" && (
                      <div className="overflow-x-auto border border-slate-200 dark:border-slate-700 rounded-lg">
                        <table className="w-full text-sm">
                          <thead className="bg-slate-50 dark:bg-slate-900 text-xs uppercase text-slate-500 dark:text-slate-400">
                            <tr>
                              {[
                                "Date",
                                "Item Name",
                                "Type",
                                "Quantity Issued",
                                "Available Balance",
                                "Issued To / Party",
                                "Reference / Remarks",
                              ].map((h) => (
                                <th
                                  key={h}
                                  className="px-3 py-2.5 text-left font-semibold whitespace-nowrap"
                                >
                                  {h}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                            {stockOutRows.length > 0 ? (
                              stockOutRows.map((row) => (
                                <tr
                                  key={row.id}
                                  className="hover:bg-slate-50 dark:hover:bg-slate-700/40"
                                >
                                  <td className="px-3 py-2.5 whitespace-nowrap">
                                    {fmtDate(row.txn_date)}
                                  </td>
                                  <td className="px-3 py-2.5 font-medium text-slate-900 dark:text-white">
                                    <span className="flex items-center gap-1.5">
                                      <i className="mgc_box_iso_line text-rose-500" />
                                      {row.item_name || "—"}
                                    </span>
                                  </td>
                                  <td className="px-3 py-2.5 text-slate-500 whitespace-nowrap">
                                    {row.item_kind || "Consumable"}
                                  </td>
                                  <td className="px-3 py-2.5 font-semibold text-rose-700 dark:text-rose-400 whitespace-nowrap">
                                    -{fmtNumber(row.quantity)} {row.unit || ""}
                                  </td>
                                  <td className="px-3 py-2.5 font-bold text-slate-800 dark:text-slate-100 whitespace-nowrap">
                                    {fmtNumber(availableForRow(row))} {row.unit || ""}
                                  </td>
                                  <td className="px-3 py-2.5 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                                    {row.donor_name || "—"}
                                  </td>
                                  <td className="px-3 py-2.5 text-slate-500 text-xs whitespace-nowrap">
                                    {row.reference_no || row.remarks || "—"}
                                  </td>
                                </tr>
                              ))
                            ) : (
                              <tr>
                                <td
                                  colSpan={7}
                                  className="py-8 text-center text-slate-400"
                                >
                                  No project stock out transactions found.
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {/* ── Tab: Inventory Ledger ── */}
                    {activeProjectTab === "ledger" && (
                      <div className="overflow-x-auto border border-slate-200 dark:border-slate-700 rounded-lg">
                        <table className="w-full text-sm">
                          <thead className="bg-slate-50 dark:bg-slate-900 text-xs uppercase text-slate-500 dark:text-slate-400">
                            <tr>
                              {[
                                "Date",
                                "Item Name",
                                "Direction",
                                "Type",
                                "Txn Quantity",
                                "Balance After",
                                "Party / Reference",
                              ].map((h) => (
                                <th
                                  key={h}
                                  className="px-3 py-2.5 text-left font-semibold whitespace-nowrap"
                                >
                                  {h}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                            {ledgerRowsWithBalance.length > 0 ? (
                              ledgerRowsWithBalance.map((row) => {
                                const isIn = row.txn_type === "IN";
                                return (
                                  <tr
                                    key={`${row.txn_type}-${row.id}`}
                                    className="hover:bg-slate-50 dark:hover:bg-slate-700/40"
                                  >
                                    <td className="px-3 py-2.5 whitespace-nowrap">
                                      {fmtDate(row.txn_date)}
                                    </td>
                                    <td className="px-3 py-2.5 font-medium text-slate-900 dark:text-white">
                                      {row.item_name || "—"}
                                    </td>
                                    <td className="px-3 py-2.5 whitespace-nowrap">
                                      <span
                                        className={`inline-flex px-2 py-0.5 rounded text-xs font-semibold ${
                                          isIn
                                            ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300"
                                            : "bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300"
                                        }`}
                                      >
                                        {isIn ? "Stock In" : "Stock Out"}
                                      </span>
                                    </td>
                                    <td className="px-3 py-2.5 text-slate-500 whitespace-nowrap">
                                      {row.item_kind || "—"}
                                    </td>
                                    <td
                                      className={`px-3 py-2.5 font-semibold whitespace-nowrap ${
                                        isIn
                                          ? "text-green-700 dark:text-green-400"
                                          : "text-rose-700 dark:text-rose-400"
                                      }`}
                                    >
                                      {isIn ? "+" : "-"}
                                      {fmtNumber(row.quantity)} {row.unit || ""}
                                    </td>
                                    <td className="px-3 py-2.5 font-bold text-slate-800 dark:text-slate-100 whitespace-nowrap">
                                      {fmtNumber((row as any).balance_after)}{" "}
                                      {row.unit || ""}
                                    </td>
                                    <td className="px-3 py-2.5 text-slate-500 text-xs whitespace-nowrap font-mono">
                                      {row.reference_no ||
                                        row.donor_name ||
                                        row.remarks ||
                                        "—"}
                                    </td>
                                  </tr>
                                );
                              })
                            ) : (
                              <tr>
                                <td
                                  colSpan={7}
                                  className="py-8 text-center text-slate-400"
                                >
                                  No inventory ledger records found.
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {/* ── Tab: Project Funds ── */}
                    {activeProjectTab === "funds" && (
                      <div className="overflow-x-auto border border-slate-200 dark:border-slate-700 rounded-lg">
                        <table className="w-full text-sm">
                          <thead className="bg-slate-50 dark:bg-slate-900 text-xs uppercase text-slate-500 dark:text-slate-400">
                            <tr>
                              {[
                                "Donor Name",
                                "Donation No",
                                "Date",
                                "Amount Received",
                                "Reserved Used",
                                "Remaining Balance",
                                "Payment Status",
                              ].map((h) => (
                                <th
                                  key={h}
                                  className="px-3 py-2.5 text-left font-semibold whitespace-nowrap"
                                >
                                  {h}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                            {fundRows.length > 0 ? (
                              fundRows.map((row, idx) => (
                                <tr
                                  key={`${row.donation_id}-${row.donation_no || idx}`}
                                  className="hover:bg-slate-50 dark:hover:bg-slate-700/40"
                                >
                                  <td className="px-3 py-2.5 font-medium text-slate-900 dark:text-white">
                                    {row.donor_name || "—"}
                                  </td>
                                  <td className="px-3 py-2.5 font-semibold text-primary whitespace-nowrap">
                                    {row.donation_no || `#${row.donation_id}`}
                                  </td>
                                  <td className="px-3 py-2.5 whitespace-nowrap">
                                    {fmtDate(row.donation_date)}
                                  </td>
                                  <td className="px-3 py-2.5 font-bold text-green-700 dark:text-green-400 whitespace-nowrap">
                                    {fmt(row.amount)}
                                  </td>
                                  <td className="px-3 py-2.5 text-slate-500 whitespace-nowrap">
                                    {fmt(row.utilized)}
                                  </td>
                                  <td className="px-3 py-2.5 font-bold text-amber-700 dark:text-amber-400 whitespace-nowrap">
                                    {fmt(row.balance)}
                                  </td>
                                  <td className="px-3 py-2.5 whitespace-nowrap">
                                    <Badge
                                      text={row.payment_status}
                                      color={statusColor(row.payment_status)}
                                    />
                                  </td>
                                </tr>
                              ))
                            ) : (
                              <tr>
                                <td
                                  colSpan={7}
                                  className="py-8 text-center text-slate-400"
                                >
                                  No project fund donations found.
                                </td>
                              </tr>
                            )}
                          </tbody>
                          {fundRows.length > 0 && (
                            <tfoot className="bg-slate-50 dark:bg-slate-900 font-bold border-t border-slate-200 dark:border-slate-700">
                              <tr>
                                <td
                                  colSpan={3}
                                  className="px-3 py-2.5 text-xs uppercase text-slate-500"
                                >
                                  Total Funds
                                </td>
                                <td className="px-3 py-2.5 text-green-700 dark:text-green-400">
                                  {fmt(fundSummary.total_received)}
                                </td>
                                <td className="px-3 py-2.5 text-slate-600">
                                  {fmt(
                                    fundSummary.reserved_utilized ||
                                      fundSummary.total_spent,
                                  )}
                                </td>
                                <td className="px-3 py-2.5 text-amber-700 dark:text-amber-400">
                                  {fmt(fundSummary.balance)}
                                </td>
                                <td />
                              </tr>
                            </tfoot>
                          )}
                        </table>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ── Summary stat cards ── */}
        <div
          className={`grid gap-4 ${inkind ? "grid-cols-2 md:grid-cols-3" : "grid-cols-2 md:grid-cols-2"}`}
        >
          {!inkind && (
            <div className="card p-5 border border-slate-200 dark:border-slate-700 bg-green-50 dark:bg-green-900/10">
              <p className="text-xs font-semibold uppercase text-green-700 dark:text-green-400 mb-1">
                Total Donated (Monetary)
              </p>
              <p className="text-2xl font-bold text-green-800 dark:text-green-300">
                {fmt(monetaryTotal)}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {payments.length} payment transaction(s)
              </p>
            </div>
          )}
          {inkind && (
            <>
              <div className="card p-5 border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-900/10">
                <p className="text-xs font-semibold uppercase text-blue-700 dark:text-blue-400 mb-1">
                  In-Kind Items
                </p>
                <p className="text-2xl font-bold text-blue-800 dark:text-blue-300">
                  {items.length}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Total qty: {inkindTotal}
                </p>
              </div>
            </>
          )}
          <div className="card p-5 border border-slate-200 dark:border-slate-700">
            <p className="text-xs font-semibold uppercase text-slate-500 mb-1">
              Donation Records
            </p>
            <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">
              {donations.length || 1}
            </p>
            <p className="text-xs text-slate-500 mt-1">Recorded entries</p>
          </div>
          <div className="card p-5 border border-slate-200 dark:border-slate-700">
            <p className="text-xs font-semibold uppercase text-slate-500 mb-1">
              Receipts Issued
            </p>
            <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">
              {receipts.length}
            </p>
            <p className="text-xs text-slate-500 mt-1">Receipt documents</p>
          </div>
        </div>

        {/* ── Donation History ── */}
        {donations.length > 0 && (
          <SectionCard
            title="Donation History"
            subtitle="All recorded donations for this donor"
          >
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 dark:bg-slate-700 text-xs uppercase text-slate-500 dark:text-slate-400">
                  <tr>
                    {[
                      "#",
                      "Donation No",
                      "Date",
                      "Category",
                      "Type",
                      "Amount",
                      "Payment Method",
                      "Status",
                      "Purpose",
                    ].map((h) => (
                      <th
                        key={h}
                        className="px-3 py-2.5 text-left font-semibold whitespace-nowrap"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                  {donations.map((d: any, i: number) => (
                    <tr
                      key={i}
                      className="hover:bg-slate-50 dark:hover:bg-slate-700/40"
                    >
                      <td className="px-3 py-2.5 text-slate-400 text-xs">
                        {i + 1}
                      </td>
                      <td className="px-3 py-2.5 font-medium text-primary whitespace-nowrap">
                        {d.donation_number || "—"}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        {fmtDate(d.donation_date)}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        {d.donation_category || "—"}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        {d.donation_type || "—"}
                      </td>
                      <td className="px-3 py-2.5 font-semibold whitespace-nowrap">
                        {isInKind(d.donation_category) ? (
                          <span className="text-blue-600 text-xs font-medium">
                            In-Kind
                          </span>
                        ) : (
                          fmt(d.amount)
                        )}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        {d.payment_method || "—"}
                      </td>
                      <td className="px-3 py-2.5">
                        <Badge text={d.status} color={statusColor(d.status)} />
                      </td>
                      <td className="px-3 py-2.5 text-slate-500 whitespace-nowrap">
                        {d.purpose || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
                {!inkind && monetaryTotal > 0 && (
                  <tfoot className="bg-slate-50 dark:bg-slate-700 border-t border-slate-200 dark:border-slate-600">
                    <tr>
                      <td
                        colSpan={5}
                        className="px-3 py-2.5 text-xs font-semibold text-slate-500 uppercase"
                      >
                        Total
                      </td>
                      <td className="px-3 py-2.5 font-bold text-green-700 dark:text-green-400">
                        {fmt(monetaryTotal)}
                      </td>
                      <td colSpan={3} />
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </SectionCard>
        )}

        {/* ── In-Kind Items ── */}
        {items.length > 0 && (
          <SectionCard
            title="In-Kind Items Donated"
            subtitle="Physical goods donated in this contribution"
          >
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 dark:bg-slate-700 text-xs uppercase text-slate-500 dark:text-slate-400">
                  <tr>
                    {[
                      "#",
                      "Item Name",
                      "Category",
                      "Allocation",
                      "Quantity",
                      "Unit",
                      "Remarks",
                    ].map((h) => (
                      <th
                        key={h}
                        className="px-3 py-2.5 text-left font-semibold whitespace-nowrap"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                  {items.map((item: any, i: number) => (
                    <tr
                      key={i}
                      className="hover:bg-slate-50 dark:hover:bg-slate-700/40"
                    >
                      <td className="px-3 py-2.5 text-slate-400 text-xs">
                        {i + 1}
                      </td>
                      <td className="px-3 py-2.5 font-medium">
                        <span className="flex items-center gap-1.5">
                          <i className="mgc_package_line text-blue-500" />
                          {item.item_name || "—"}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-slate-500">
                        {item.donation_category || "—"}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        {item.is_project_specific || isProjSpecific ? (
                          <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300 border border-purple-200 dark:border-purple-800 font-medium">
                            <i className="mgc_projector_2_line" /> {linkedProjName || "Project Stock"}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                            General Stock
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 font-semibold">
                        {item.quantity ?? "—"}
                      </td>
                      <td className="px-3 py-2.5">{item.unit || "—"}</td>
                      <td className="px-3 py-2.5 text-slate-500 text-xs">
                        {item.remarks || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-slate-50 dark:bg-slate-700 border-t border-slate-200 dark:border-slate-600">
                  <tr>
                    <td
                      colSpan={4}
                      className="px-3 py-2.5 text-xs font-semibold text-slate-500 uppercase"
                    >
                      Total Items
                    </td>
                    <td className="px-3 py-2.5 font-bold text-blue-700 dark:text-blue-400">
                      {inkindTotal}
                    </td>
                    <td colSpan={2} />
                  </tr>
                </tfoot>
              </table>
            </div>
          </SectionCard>
        )}

        {/* ── Payment Transactions ── */}
        {!inkind && payments.length > 0 && (
          <SectionCard
            title="Payment Transactions"
            subtitle="All payment records for this donation"
          >
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 dark:bg-slate-700 text-xs uppercase text-slate-500 dark:text-slate-400">
                  <tr>
                    {[
                      "#",
                      "Date",
                      "Method",
                      "Amount",
                      "Ref / Cheque No",
                      "Status",
                      "Remarks",
                    ].map((h) => (
                      <th
                        key={h}
                        className="px-3 py-2.5 text-left font-semibold whitespace-nowrap"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                  {payments.map((p: any, i: number) => (
                    <tr
                      key={i}
                      className="hover:bg-slate-50 dark:hover:bg-slate-700/40"
                    >
                      <td className="px-3 py-2.5 text-slate-400 text-xs">
                        {i + 1}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        {fmtDate(p.payment_date || p.transaction_date)}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        {p.payment_method || "—"}
                      </td>
                      <td className="px-3 py-2.5 font-semibold text-green-700 dark:text-green-400 whitespace-nowrap">
                        {p.amount != null ? fmt(p.amount) : "—"}
                      </td>
                      <td className="px-3 py-2.5 text-slate-500 whitespace-nowrap">
                        {p.transaction_ref || p.cheque_number || "—"}
                      </td>
                      <td className="px-3 py-2.5">
                        <Badge
                          text={p.payment_status}
                          color={statusColor(p.payment_status)}
                        />
                      </td>
                      <td className="px-3 py-2.5 text-slate-500 text-xs">
                        {p.remarks || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
                {monetaryTotal > 0 && (
                  <tfoot className="bg-slate-50 dark:bg-slate-700 border-t border-slate-200 dark:border-slate-600">
                    <tr>
                      <td
                        colSpan={3}
                        className="px-3 py-2.5 text-xs font-semibold text-slate-500 uppercase"
                      >
                        Total
                      </td>
                      <td className="px-3 py-2.5 font-bold text-green-700 dark:text-green-400">
                        {fmt(monetaryTotal)}
                      </td>
                      <td colSpan={3} />
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </SectionCard>
        )}

        {/* ── Receipts ── */}
        {receipts.length > 0 && (
          <SectionCard
            title="Receipts Issued"
            subtitle="Acknowledgement receipts for this donation"
          >
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 dark:bg-slate-700 text-xs uppercase text-slate-500 dark:text-slate-400">
                  <tr>
                    {["#", "Receipt No", "Date", "Amount", "CSR", "Notes"].map(
                      (h) => (
                        <th
                          key={h}
                          className="px-3 py-2.5 text-left font-semibold whitespace-nowrap"
                        >
                          {h}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                  {receipts.map((r: any, i: number) => (
                    <tr
                      key={i}
                      className="hover:bg-slate-50 dark:hover:bg-slate-700/40"
                    >
                      <td className="px-3 py-2.5 text-slate-400 text-xs">
                        {i + 1}
                      </td>
                      <td className="px-3 py-2.5 font-medium text-primary">
                        {r.receipt_number || r.invoice_number || "—"}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        {fmtDate(r.receipt_date)}
                      </td>
                      <td className="px-3 py-2.5 font-semibold">
                        {r.amount != null ? fmt(r.amount) : "—"}
                      </td>
                      <td className="px-3 py-2.5">
                        {r.receipt_for_csr ? (
                          <Badge text="CSR" color="bg-blue-100 text-blue-700" />
                        ) : (
                          <span className="text-slate-400 text-xs">No</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-slate-500 text-xs">
                        {r.notes || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SectionCard>
        )}

        {/* ── Donor Contact Info ── */}
        {(donation.contact_kyc?.mobile || donation.contact_kyc?.email) && (
          <SectionCard title="Donor Contact">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Field label="Mobile" value={donation.contact_kyc?.mobile} />
              <Field label="Email" value={donation.contact_kyc?.email} />
              <Field label="City" value={donation.contact_kyc?.city} />
              <Field label="State" value={donation.contact_kyc?.state} />
              <Field
                label="PAN Number"
                value={donation.contact_kyc?.pan_number}
              />
              <Field
                label="KYC Status"
                value={donation.contact_kyc?.kyc_status}
              />
            </div>
          </SectionCard>
        )}
      </div>
    </div>
  );
};

export default DonationsDetail;
