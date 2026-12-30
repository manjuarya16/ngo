import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { PageBreadcrumb, Preloader } from "../../../components";
import { useStockStore } from "@/store/stockStore";
import { detectUnit } from "@/helpers";
import type { StockItemDetail } from "@/interface/stockInterface";
import { fmtDate, fmtNumber, statusClass } from "./components";

type DetailTab =
  | "ledger"
  | "stockin"
  | "stockout"
  | "adjustments"
  | "funds"
  | "audit"
  | "documents"
  | "beneficiaries"
  | "donors"
  | "projects";

const money = (value: unknown) => `Rs. ${fmtNumber(value)}`;

const numberValue = (value: unknown) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const fmtHeaderDate = (dateStr?: string | null) => {
  if (!dateStr) return "";
  return new Date(dateStr)
    .toLocaleDateString("en-US", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })
    .toUpperCase(); // e.g. "17 JUN 2026"
};

const fmtTime = (dateStr?: string | null) => {
  if (!dateStr) return "";
  return new Date(dateStr).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

const getInitials = (name?: string | null) => {
  if (!name) return "SYS";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

const EmptyRows = ({ colSpan }: { colSpan: number }) => (
  <tr>
    <td colSpan={colSpan} className="py-12 text-center text-slate-400">
      <i className="mgc_inbox_line text-4xl block mb-2 opacity-50" />
      No records found
    </td>
  </tr>
);

const SimpleTable = ({
  headings,
  rows,
}: {
  headings: string[];
  rows: (string | number | ReactNode | null | undefined)[][];
}) => (
  <div className="overflow-x-hidden">
    <table className="table-fixed w-full divide-y divide-slate-200 dark:divide-slate-700">
      <thead className="bg-slate-50 dark:bg-slate-900">
        <tr>
          {headings.map((heading) => (
            <th
              key={heading}
              className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400"
            >
              {heading}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
        {rows.length ? (
          rows.map((row, rowIndex) => (
            <tr
              key={rowIndex}
              className="hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors"
            >
              {row.map((cell, cellIndex) => (
                <td
                  key={`${rowIndex}-${cellIndex}`}
                  className="px-4 py-4 text-sm text-slate-700 dark:text-slate-300 truncate"
                >
                  {cell ?? "-"}
                </td>
              ))}
            </tr>
          ))
        ) : (
          <EmptyRows colSpan={headings.length} />
        )}
      </tbody>
    </table>
  </div>
);

const DetailStat = ({
  label,
  value,
  sub,
  icon,
  tone,
  borderTone,
}: {
  label: string;
  value: string;
  sub?: string;
  icon: string;
  tone: string;
  borderTone: string;
}) => (
  <div
    className={`card border-l-4 ${borderTone} p-5 hover:shadow-md transition-all duration-200`}
  >
    <div className="flex items-center gap-4">
      <div
        className={`h-12 w-12 rounded-xl inline-flex items-center justify-center shrink-0 ${tone}`}
      >
        <i className={`${icon} text-2xl`} />
      </div>
      <div className="min-w-0">
        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
          {label}
        </p>
        <h3 className="text-xl font-extrabold text-slate-950 dark:text-white mt-0.5 truncate">
          {value}
        </h3>
        {sub && <p className="text-xs text-slate-400 mt-0.5 truncate">{sub}</p>}
      </div>
    </div>
  </div>
);

const Pill = ({
  children,
  tone = "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
}: {
  children: ReactNode;
  tone?: string;
}) => (
  <span
    className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${tone}`}
  >
    {children}
  </span>
);

const DocumentCard = ({ document }: { document: any }) => (
  <div className="flex items-center gap-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm hover:shadow-md transition-all duration-200 group">
    <div className="h-12 w-12 shrink-0 rounded-xl bg-primary/10 text-primary inline-flex items-center justify-center group-hover:bg-primary group-hover:text-white transition-all duration-200">
      <i className="mgc_file_line text-2xl" />
    </div>
    <div className="min-w-0 flex-1">
      <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
        {document.document_name || "Stock document"}
      </p>
      <p className="text-xs text-slate-400 mt-0.5">
        {document.document_type || "Document"} • {fmtDate(document.uploaded_at)}
      </p>
      {document.reference_no && (
        <p className="text-[11px] font-mono text-slate-500 mt-1">
          Ref: {document.reference_no}
        </p>
      )}
    </div>
    {document.document_url ? (
      <a
        href={document.document_url}
        target="_blank"
        rel="noreferrer"
        className="btn bg-slate-100 hover:bg-primary hover:text-white dark:bg-slate-800 dark:hover:bg-primary px-3 py-1.5 text-xs font-semibold rounded-lg flex items-center gap-1 transition-all duration-200"
      >
        <i className="mgc_eye_2_line text-sm" />
        View
      </a>
    ) : (
      <span className="text-xs text-slate-400">No file</span>
    )}
  </div>
);

const StockItemDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { getItemDetail, loading } = useStockStore();
  const [detail, setDetail] = useState<StockItemDetail | null>(null);
  const [activeTab, setActiveTab] = useState<DetailTab>("ledger");

  useEffect(() => {
    if (!id) return;
    getItemDetail(id).then(setDetail);
  }, [id, getItemDetail]);

  const item = detail?.item;
  const stats = detail?.stats || {};

  const isLowStock = useMemo(() => {
    if (!item) return false;
    return (
      Number(item.min_stock || 0) > 0 &&
      Number(item.current_stock || 0) <= Number(item.min_stock || 0)
    );
  }, [item]);

  const recentActivities = useMemo(() => {
    return [...(detail?.activity || [])]
      .sort(
        (a, b) =>
          new Date(b.activity_date || "").getTime() -
          new Date(a.activity_date || "").getTime(),
      )
      .slice(0, 5);
  }, [detail?.activity]);

  const resolveUnit = (rowUnit?: string, itemObj?: any) => {
    const isValid = (u?: string) => u && u !== "Piece" && u !== "Pcs";
    if (isValid(rowUnit)) return rowUnit;
    if (isValid(itemObj?.unit)) return itemObj.unit;
    const categoryName = itemObj?.benefit_category_name || itemObj?.category || "";
    const itemName = itemObj?.benefit_item_name || itemObj?.name || "";
    return detectUnit(categoryName, itemName);
  };

  const tabCounts: Record<DetailTab, number> = {
    ledger: detail?.ledger?.length || 0,
    stockin: detail?.stock_in?.length || 0,
    stockout: detail?.stock_out?.length || 0,
    adjustments: detail?.adjustments?.length || 0,
    funds: detail?.funds?.length || 0,
    audit: detail?.audit_history?.length || 0,
    documents: detail?.documents?.length || 0,
    beneficiaries: detail?.beneficiaries?.length || 0,
    donors: detail?.donors?.length || 0,
    projects: detail?.projects?.length || 0,
  };

  if (loading && !detail) {
    return (
      <div className="flex h-72 items-center justify-center">
        <Preloader />
      </div>
    );
  }

  if (!item) {
    return (
      <div>
        <PageBreadcrumb
          title="Stock Item Detail"
          name="Stock Item Detail"
          breadCrumbItems={["Apps", "Stock Management", "Item Detail"]}
        />
        <div className="card mt-6 p-10 text-center text-slate-500">
          Stock item not found.
        </div>
      </div>
    );
  }

  const tabs: { key: DetailTab; label: string; icon: string }[] = [
    { key: "ledger", label: "Ledger", icon: "mgc_bill_line" },
    { key: "stockin", label: "Stock In", icon: "mgc_arrow_up_line" },
    { key: "stockout", label: "Stock Out", icon: "mgc_arrow_down_line" },
    { key: "funds", label: "Funds", icon: "mgc_safe_line" },
    { key: "beneficiaries", label: "Beneficiaries", icon: "mgc_group_line" },
    { key: "donors", label: "Donors", icon: "mgc_hand_heart_line" },
    { key: "projects", label: "Projects", icon: "mgc_clipboard_line" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <PageBreadcrumb
          title="Stock Item Detail"
          name="Stock Item Detail"
          breadCrumbItems={["Apps", "Stock Management", "Item Detail"]}
        />
        <button
          onClick={() => navigate("/apps/stock-management")}
          className="btn bg-slate-100 hover:bg-slate-200 text-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm transition-all"
        >
          <i className="mgc_arrow_left_line text-lg" />
          Back to Stock
        </button>
      </div>

      <div className="space-y-6">
        <div className="card p-6 overflow-hidden relative border border-slate-100 dark:border-slate-800 shadow-sm">
          <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-2xl pointer-events-none" />
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start justify-between">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
              <div className="h-16 w-16 rounded-2xl bg-primary/10 text-primary inline-flex shrink-0 items-center justify-center shadow-inner">
                <i className="mgc_package_2_line text-3xl" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-extrabold uppercase tracking-widest text-primary">
                  {item.code || `STK-${item.id}`}
                </p>
                <h2 className="mt-1 text-2xl font-extrabold text-slate-950 dark:text-white">
                  {item.name}
                </h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Pill tone="bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300">
                    {item.category ||
                      (item as any).benefit_category_name ||
                      "-"}
                  </Pill>
                  <Pill tone="bg-cyan-100 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-300">
                    {item.unit}
                  </Pill>
                  <Pill tone={statusClass(item)}>
                    {item.status === "Inactive" || item.status === "I"
                      ? "Inactive"
                      : "Active"}
                  </Pill>
                  {isLowStock && (
                    <Pill tone="bg-danger/10 text-danger animate-pulse">
                      Low Stock Warning
                    </Pill>
                  )}
                </div>
              </div>
            </div>
            <div className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2 lg:self-start bg-slate-50 dark:bg-slate-900/50 p-4 rounded-xl border border-slate-100 dark:border-slate-800">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Created On
                </p>
                <p className="font-semibold text-slate-700 dark:text-slate-300 mt-0.5">
                  {fmtDate(item.created_at)}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Last Updated
                </p>
                <p className="font-semibold text-slate-700 dark:text-slate-300 mt-0.5">
                  {fmtDate(item.updated_at)}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <DetailStat
            label="Current Stock"
            value={`${fmtNumber(item.current_stock)} ${item.unit}`}
            sub={isLowStock ? "Below threshold" : "Available in inventory"}
            icon="mgc_package_line"
            tone="bg-primary/10 text-primary"
            borderTone="border-l-primary"
          />
          <DetailStat
            label="Total Received"
            value={`${fmtNumber(stats.total_received)} ${item.unit}`}
            sub={`${fmtNumber(stats.receipt_count)} inbound entries`}
            icon="mgc_arrow_up_circle_line"
            tone="bg-success/10 text-success"
            borderTone="border-l-success"
          />
          <DetailStat
            label="Total Issued"
            value={`${fmtNumber(stats.total_issued)} ${item.unit}`}
            sub={`${fmtNumber(stats.issue_count)} distributions`}
            icon="mgc_arrow_down_circle_line"
            tone="bg-danger/10 text-danger"
            borderTone="border-l-danger"
          />
          <DetailStat
            label="Current Value"
            value={money(stats.total_stock_value)}
            sub={`Avg Cost: ${money(stats.average_unit_cost)}`}
            icon="mgc_currency_rupee_line"
            tone="bg-warning/10 text-warning"
            borderTone="border-l-warning"
          />
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <div className="card h-full border border-slate-100 dark:border-slate-800 shadow-sm">
            <div className="border-b border-slate-100 dark:border-slate-800 p-5">
              <h3 className="font-bold text-slate-900 dark:text-white">
                Item Information
              </h3>
            </div>
            <div className="grid gap-y-5 gap-x-4 p-5 sm:grid-cols-3">
              {[
                ["Stock Item Name", item.name],
                [
                  "Benefit Category",
                  (item as any).benefit_category_name || "-",
                ],
                ["Benefit Item", (item as any).benefit_item_name || "-"],
                ["Stock Unit", item.unit],
                ["Location / Rack", item.location || "-"],
                [
                  "Minimum Threshold",
                  `${fmtNumber(item.min_stock || 0)} ${item.unit}`,
                ],
                ["Current Status", item.status || "Active"],
              ].map(([label, value]) => (
                <div key={label} className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    {label}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-slate-800 dark:text-slate-200 truncate">
                    {value}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="card h-full border border-slate-100 dark:border-slate-800 shadow-sm flex flex-col">
            {/* Header */}
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 inline-flex items-center justify-center">
                  <i className="mgc_time_line text-xl" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 dark:text-white text-base">
                    Recent Activity
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {item.name} • {item.code || `STK-${item.id}`}
                  </p>
                </div>
              </div>
              <span className="text-xs bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400 px-3 py-1 font-semibold rounded-full">
                {recentActivities.length} latest events
              </span>
            </div>

            {/* Legend row */}
            <div className="flex flex-wrap gap-x-4 gap-y-1.5 border-b border-slate-100 dark:border-slate-800 p-4 bg-slate-50/50 dark:bg-slate-900/50 text-[11px] text-slate-500 font-medium select-none">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-success" /> Stock In
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-danger" /> Stock Out
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-warning" /> Adjustment
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-info" /> Audit
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-purple-500" /> Fund
                Charge
              </span>
            </div>

            {/* Scrollable list */}
            <div className="p-5 flex-1 overflow-y-auto max-h-[380px] min-h-[300px] scrollbar-none relative">
              <div className="relative">
                {recentActivities.length ? (
                  (() => {
                    let lastDateStr = "";
                    return recentActivities.map((activity, idx) => {
                      const currentDateStr = fmtHeaderDate(
                        activity.activity_date,
                      );
                      const showDateHeader = currentDateStr !== lastDateStr;
                      lastDateStr = currentDateStr;

                      // Match record to lookup full fields
                      const matchRecord = (() => {
                        if (activity.type === "IN") {
                          return (detail?.stock_in || []).find(
                            (r) => r.id === activity.ref_id,
                          );
                        }
                        if (activity.type === "OUT") {
                          return (detail?.stock_out || []).find(
                            (r) => r.id === activity.ref_id,
                          );
                        }
                        if (activity.type === "ADJUSTMENT") {
                          return (detail?.adjustments || []).find(
                            (r: any) => r.id === activity.ref_id,
                          );
                        }
                        if (activity.type === "AUDIT") {
                          return (detail?.audit_history || []).find(
                            (r: any) => r.id === activity.ref_id,
                          );
                        }
                        return null;
                      })();

                      // Color / Icon configuration
                      const isQtyPositive = Number(activity.qty) > 0;
                      let typeLabel = "Stock In";
                      let tagClass =
                        "bg-success/10 text-success dark:bg-success/20 dark:text-success";
                      let borderClass = "border-success text-success";
                      let iconClass = "mgc_arrow_up_line text-success";
                      let qtySign = "↑";
                      let qtyClass =
                        "bg-success/5 text-success border border-success/20 dark:bg-success/10";
                      let totalValue = Math.abs(
                        numberValue(activity.qty) *
                        numberValue(activity.unit_cost),
                      );

                      if (activity.type === "OUT") {
                        typeLabel = "Stock Out";
                        tagClass =
                          "bg-danger/10 text-danger dark:bg-danger/20 dark:text-danger";
                        borderClass = "border-danger text-danger";
                        iconClass = "mgc_arrow_down_line text-danger";
                        qtySign = "↓";
                        qtyClass =
                          "bg-danger/5 text-danger border border-danger/20 dark:bg-danger/10";
                      } else if (activity.type === "ADJUSTMENT") {
                        typeLabel = "Adjustment";
                        tagClass =
                          "bg-warning/10 text-warning dark:bg-warning/20 dark:text-warning";
                        borderClass = "border-warning text-warning";
                        iconClass = "mgc_settings_3_line text-warning";
                        qtySign = isQtyPositive ? "↑" : "↓";
                        qtyClass = isQtyPositive
                          ? "bg-success/5 text-success border border-success/20"
                          : "bg-danger/5 text-danger border border-danger/20";
                      } else if (activity.type === "AUDIT") {
                        typeLabel = "Audit";
                        tagClass =
                          "bg-info/10 text-info dark:bg-info/20 dark:text-info";
                        borderClass = "border-info text-info";
                        iconClass = "mgc_shield_line text-info";
                        qtySign = isQtyPositive
                          ? "↑"
                          : Number(activity.qty) === 0
                            ? "•"
                            : "↓";
                        qtyClass =
                          Number(activity.qty) === 0
                            ? "bg-slate-50 text-slate-600 border border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700"
                            : isQtyPositive
                              ? "bg-success/5 text-success border border-success/20"
                              : "bg-danger/5 text-danger border border-danger/20";
                        totalValue = 0; // Audits don't have monetary cost values directly
                      }

                      // Avatar info
                      let userDisplay = "System";
                      if (activity.type === "OUT") {
                        userDisplay = matchRecord?.issued_by || "System";
                      } else if (activity.type === "IN") {
                        userDisplay =
                          matchRecord?.created_by_name ||
                          matchRecord?.vendor_donor_name ||
                          "System";
                      } else if (activity.type === "ADJUSTMENT") {
                        userDisplay = matchRecord?.adjusted_by || "System";
                      } else if (activity.type === "AUDIT") {
                        userDisplay = matchRecord?.auditor_name || "System";
                      }

                      return (
                        <div key={idx}>
                          {showDateHeader && (
                            <div className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-3 mt-4 first:mt-0 select-none">
                              {currentDateStr}
                            </div>
                          )}

                          <div className="flex gap-3 items-start relative pb-6 last:pb-2">
                            {/* Vertical Line Connector */}
                            {idx < recentActivities.length - 1 && (
                              <div className="absolute left-[91px] top-8 bottom-0 w-[2px] bg-slate-100 dark:bg-slate-800" />
                            )}

                            {/* Time text (w-16) */}
                            <div className="w-16 text-right shrink-0 pt-2 text-[10px] font-semibold text-slate-400 select-none">
                              {fmtTime(activity.activity_date)}
                            </div>

                            {/* Circle Node (w-8) */}
                            <div className="flex flex-col items-center shrink-0 select-none">
                              <div
                                className={`h-8 w-8 rounded-full bg-white dark:bg-slate-900 border-2 flex items-center justify-center relative z-10 ${borderClass} shadow-sm`}
                              >
                                <i
                                  className={`${iconClass} text-sm font-bold`}
                                />
                              </div>
                            </div>

                            {/* Right Card Content */}
                            <div className="flex-1 min-w-0">
                              <div className="bg-white dark:bg-slate-900/40 border border-slate-150 dark:border-slate-800 rounded-xl p-4 shadow-sm hover:shadow transition-shadow">
                                <div className="flex items-start justify-between gap-3">
                                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                                    {activity.type === "OUT" && (
                                      <>
                                        {fmtNumber(activity.qty)} {item.unit}{" "}
                                        issued to{" "}
                                        <span className="text-slate-900 dark:text-white font-extrabold">
                                          {activity.party}
                                        </span>
                                      </>
                                    )}
                                    {activity.type === "IN" && (
                                      <>
                                        {fmtNumber(activity.qty)} {item.unit}{" "}
                                        {matchRecord?.source === "Donation"
                                          ? "donated by"
                                          : "received from"}{" "}
                                        <span className="text-slate-900 dark:text-white font-extrabold">
                                          {activity.party}
                                        </span>
                                      </>
                                    )}
                                    {activity.type === "ADJUSTMENT" && (
                                      <>
                                        Stock adjustment:{" "}
                                        <span className="text-slate-900 dark:text-white font-extrabold">
                                          {isQtyPositive ? "+" : ""}
                                          {fmtNumber(activity.qty)} {item.unit}
                                        </span>{" "}
                                        ({activity.title})
                                      </>
                                    )}
                                    {activity.type === "AUDIT" && (
                                      <>
                                        Inventory Audit: Variance{" "}
                                        <span className="text-slate-900 dark:text-white font-extrabold">
                                          {isQtyPositive ? "+" : ""}
                                          {fmtNumber(activity.qty)} {item.unit}
                                        </span>
                                      </>
                                    )}
                                  </h4>
                                  <span
                                    className={`text-[9px] uppercase tracking-wider font-extrabold px-1.5 py-0.5 rounded-md shrink-0 ${tagClass}`}
                                  >
                                    {typeLabel}
                                  </span>
                                </div>

                                {/* Detail badges row */}
                                <div className="flex flex-wrap gap-1.5 mt-2.5">
                                  {/* Qty Badge */}
                                  <span
                                    className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md text-[10px] font-bold ${qtyClass}`}
                                  >
                                    <span>{qtySign}</span>
                                    {fmtNumber(
                                      Math.abs(Number(activity.qty)),
                                    )}{" "}
                                    {item.unit}
                                  </span>

                                  {/* Value Badge */}
                                  {totalValue > 0 && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-100 dark:bg-purple-950/20 dark:text-purple-300 dark:border-purple-900/40">
                                      <span>💰</span>
                                      {activity.type === "ADJUSTMENT"
                                        ? isQtyPositive
                                          ? "+"
                                          : "-"
                                        : ""}
                                      ₹{fmtNumber(totalValue)}
                                      {activity.type === "ADJUSTMENT" &&
                                        " value"}
                                    </span>
                                  )}

                                  {/* Context Badges */}
                                  {activity.type === "OUT" && matchRecord && (
                                    <>
                                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-50 text-slate-500 border border-slate-100 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700/80">
                                        PURPOSE{" "}
                                        <b className="text-slate-700 dark:text-slate-200 font-bold">
                                          {matchRecord.purpose}
                                        </b>
                                      </span>
                                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-50 text-slate-500 border border-slate-100 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700/80">
                                        PROJECT{" "}
                                        <b className="text-slate-700 dark:text-slate-200 font-bold">
                                          {matchRecord.project_code ||
                                            matchRecord.project_id ||
                                            "-"}
                                        </b>
                                      </span>
                                    </>
                                  )}

                                  {activity.type === "IN" && matchRecord && (
                                    <>
                                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-50 text-slate-500 border border-slate-100 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700/80">
                                        SOURCE{" "}
                                        <b className="text-slate-700 dark:text-slate-200 font-bold">
                                          {matchRecord.source}
                                        </b>
                                      </span>
                                      {matchRecord.source === "Donation" ? (
                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-50 text-slate-500 border border-slate-100 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700/80">
                                          DONATION ID{" "}
                                          <b className="text-slate-700 dark:text-slate-200 font-bold">
                                            {matchRecord.linked_donation_id ||
                                              matchRecord.donation_item_id ||
                                              "-"}
                                          </b>
                                        </span>
                                      ) : (
                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-50 text-slate-500 border border-slate-100 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700/80">
                                          INVOICE{" "}
                                          <b className="text-slate-700 dark:text-slate-200 font-bold">
                                            {matchRecord.invoice_no || "-"}
                                          </b>
                                        </span>
                                      )}
                                    </>
                                  )}

                                  {activity.type === "ADJUSTMENT" &&
                                    matchRecord && (
                                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-50 text-slate-500 border border-slate-100 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700/80">
                                        TYPE{" "}
                                        <b className="text-slate-700 dark:text-slate-200 font-bold">
                                          {matchRecord.adjustment_type}
                                        </b>
                                      </span>
                                    )}

                                  {activity.type === "AUDIT" && matchRecord && (
                                    <>
                                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-50 text-slate-500 border border-slate-100 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700/80">
                                        SYSTEM{" "}
                                        <b className="text-slate-700 dark:text-slate-200 font-bold">
                                          {fmtNumber(matchRecord.system_qty)}
                                        </b>
                                      </span>
                                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-50 text-slate-500 border border-slate-100 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700/80">
                                        COUNTED{" "}
                                        <b className="text-slate-700 dark:text-slate-200 font-bold">
                                          {fmtNumber(matchRecord.counted_qty)}
                                        </b>
                                      </span>
                                    </>
                                  )}

                                  {/* Ref Badge */}
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-50 text-slate-500 border border-slate-100 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700/80 select-all font-mono">
                                    REF{" "}
                                    <b className="text-slate-700 dark:text-slate-200 font-bold">
                                      {activity.type === "IN"
                                        ? "IN"
                                        : activity.type === "OUT"
                                          ? "OUT"
                                          : activity.type === "ADJUSTMENT"
                                            ? "ADJ"
                                            : "AUD"}
                                      -{activity.ref_id}
                                    </b>
                                  </span>
                                </div>

                                {/* Remarks row if available */}
                                {activity.remarks && (
                                  <p className="text-[11px] text-slate-500 dark:text-slate-400 italic mt-2 bg-slate-50/50 dark:bg-slate-900/40 p-2 rounded-lg border border-slate-100 dark:border-slate-800/80">
                                    "{activity.remarks}"
                                  </p>
                                )}

                                {/* User metadata footer inside card */}
                                <div className="flex items-center gap-1.5 mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/80">
                                  <span className="h-5 w-5 rounded-full bg-blue-500 text-white font-extrabold text-[9px] inline-flex items-center justify-center shrink-0 shadow-sm select-none">
                                    {getInitials(userDisplay)}
                                  </span>
                                  <span className="text-[10px] text-slate-400 dark:text-slate-500 font-semibold select-none">
                                    <span className="text-slate-600 dark:text-slate-300 font-bold">
                                      {userDisplay}
                                    </span>
                                    {activity.type === "ADJUSTMENT"
                                      ? " • Approved by "
                                      : " • via "}
                                    <span className="font-mono">
                                      {activity.type === "IN"
                                        ? "IN"
                                        : activity.type === "OUT"
                                          ? "OUT"
                                          : activity.type === "ADJUSTMENT"
                                            ? "ADJ"
                                            : "AUD"}
                                      -{activity.ref_id}
                                    </span>
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    });
                  })()
                ) : (
                  <div className="py-16 text-center text-slate-400 text-sm">
                    <i className="mgc_inbox_line text-4xl block mb-2 opacity-50" />
                    No recent activity recorded
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 font-semibold bg-slate-50/30 dark:bg-slate-900/30">
              <span>
                Showing{" "}
                <b className="text-slate-700 dark:text-slate-300">
                  {recentActivities.length}
                </b>{" "}
                of{" "}
                <b className="text-slate-700 dark:text-slate-300">
                  {detail.activity.length}
                </b>{" "}
                recent events
              </span>
              <button
                onClick={() => setActiveTab("ledger")}
                className="text-primary hover:text-primary-dark font-extrabold flex items-center gap-1 transition-colors"
              >
                View Full Ledger
                <i className="mgc_arrow_right_line text-sm" />
              </button>
            </div>
          </div>
        </div>

        <div className="card border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden">
          <div className="flex flex-col gap-4 border-b border-slate-100 dark:border-slate-800 p-5 lg:flex-row lg:items-center lg:justify-between">
            <h3 className="font-bold text-slate-900 dark:text-white shrink-0">
              Transaction History & Analytics
            </h3>
            <div className="flex gap-2 overflow-x-auto pb-2 lg:pb-0 scrollbar-none">
              {tabs.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  className={`flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg transition-all duration-200 whitespace-nowrap ${activeTab === tab.key
                      ? "bg-primary/10 text-primary"
                      : "text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-900 hover:text-slate-800 dark:hover:text-slate-200"
                    }`}
                  onClick={() => setActiveTab(tab.key)}
                >
                  <i className={`${tab.icon} text-sm`} />
                  {tab.label}
                  <span
                    className={`ms-1.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${activeTab === tab.key
                        ? "bg-primary text-white"
                        : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                      }`}
                  >
                    {tabCounts[tab.key]}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {activeTab === "ledger" && (
            <SimpleTable
              headings={[
                "Date",
                "Transaction ID",
                "Type",
                "Quantity",
                "Balance After",
                "Remarks",
              ]}
              rows={(detail?.ledger || []).map((row) => [
                fmtDate(row.txn_datetime),
                <span className="font-mono font-bold text-slate-900 dark:text-slate-100">
                  TXN-{row.id || row.ref_id}
                </span>,
                <span
                  className={`inline-flex items-center gap-1 font-bold ${row.txn_type === "IN"
                      ? "text-success"
                      : row.txn_type === "OUT"
                        ? "text-danger"
                        : "text-warning"
                    }`}
                >
                  <i
                    className={
                      row.txn_type === "IN"
                        ? "mgc_arrow_up_fill"
                        : row.txn_type === "OUT"
                          ? "mgc_arrow_down_fill"
                          : "mgc_warning_fill"
                    }
                  />
                  {row.txn_type}
                </span>,
                <span
                  className={`font-bold ${row.txn_type === "IN" ? "text-success" : "text-danger"}`}
                >
                  {row.txn_type === "IN" ? "+" : "-"}
                  {fmtNumber(row.qty)} {resolveUnit(row.unit, item)}
                </span>,
                <span className="font-medium text-slate-800 dark:text-slate-200">
                  {fmtNumber(row.balance_after)} {resolveUnit(row.unit, item)}
                </span>,
                row.remarks,
              ])}
            />
          )}

          {activeTab === "stockin" && (
            <SimpleTable
              headings={[
                "Receipt ID",
                "Date Received",
                "Source Type",
                "Qty Received",
                "Unit Cost",
                "Total Value",
                "Vendor / Donor",
                "Invoice / Ref",
                "Linked Fund ID",
              ]}
              rows={(detail?.stock_in || []).map((row) => [
                <span className="font-mono font-bold">IN-{row.id}</span>,
                fmtDate(row.received_date),
                <span
                  className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${row.source === "Donation"
                      ? "bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300"
                      : "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300"
                    }`}
                >
                  {row.source}
                </span>,
                <span className="font-medium">
                  {fmtNumber(row.qty)} {resolveUnit(row.unit, item)}
                </span>,
                money(row.unit_cost),
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {money(row.total_cost)}
                </span>,
                row.vendor_donor_name,
                row.invoice_no || "-",
                (row as any).linked_receipt_no || "-",
              ])}
            />
          )}

          {activeTab === "stockout" && (
            <SimpleTable
              headings={[
                "Issue ID",
                "Date Issued",
                "Qty Issued",
                "Beneficiary",
                "Purpose",
                "Project Code",
                "Unit Cost",
                "Total Value",
                "Issued By",
              ]}
              rows={(detail?.stock_out || []).map((row) => [
                <span className="font-mono font-bold">OUT-{row.id}</span>,
                fmtDate(row.issue_date),
                <span className="font-medium text-danger">
                  {fmtNumber(row.qty)} {resolveUnit(row.unit, item)}
                </span>,
                row.beneficiary_name || row.beneficiary_id,
                <span className="inline-flex items-center rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                  {row.purpose}
                </span>,
                <span className="font-mono text-xs text-slate-500">
                  {(row as any).project_code || "-"}
                </span>,
                money(row.unit_cost),
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {money(Number(row.qty || 0) * Number(row.unit_cost || 0))}
                </span>,
                row.issued_by,
              ])}
            />
          )}

          {activeTab === "funds" && (
            <div className="p-5 space-y-6">
              <div className="grid gap-4 lg:grid-cols-2">
                {(detail?.funds || []).map((fund, index) => {
                  const allocated = Number(fund.allocated || 0);
                  const consumed = Number(fund.consumed || 0);
                  const pct =
                    allocated > 0
                      ? Math.min(100, (consumed / allocated) * 100)
                      : 0;
                  return (
                    <div
                      key={`${fund.budget_id || fund.fund_name}-${index}`}
                      className="rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm hover:shadow-md transition-shadow"
                    >
                      <div className="mb-3 flex items-start justify-between gap-3">
                        <div>
                          <p className="font-bold text-slate-800 dark:text-slate-100">
                            {fund.fund_name}
                          </p>
                          <p className="font-mono text-[11px] text-slate-400 mt-0.5">
                            Budget: {fund.budget_id || "-"} / Project:{" "}
                            {fund.project_code || "-"}
                          </p>
                        </div>
                        <Pill
                          tone={
                            pct > 80
                              ? "bg-danger/10 text-danger"
                              : pct > 50
                                ? "bg-warning/10 text-warning"
                                : "bg-success/10 text-success"
                          }
                        >
                          {fmtNumber(pct)}% used
                        </Pill>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className={`h-full rounded-full ${pct > 80
                              ? "bg-danger"
                              : pct > 50
                                ? "bg-warning"
                                : "bg-primary"
                            }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-500">
                        <span>
                          Allocated:{" "}
                          <b className="text-slate-700 dark:text-slate-300">
                            {money(fund.allocated)}
                          </b>
                        </span>
                        <span>
                          Consumed:{" "}
                          <b className="text-slate-700 dark:text-slate-300">
                            {money(fund.consumed)}
                          </b>
                        </span>
                        <span>
                          Remaining:{" "}
                          <b className="text-slate-700 dark:text-slate-300">
                            {money(fund.remaining)}
                          </b>
                        </span>
                        <span>
                          Qty Charged:{" "}
                          <b className="text-slate-700 dark:text-slate-300">
                            {fmtNumber(fund.qty_charged)} {item.unit}
                          </b>
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="border-t border-slate-100 dark:border-slate-800 pt-5">
                <h4 className="font-bold text-slate-900 dark:text-white mb-3 text-sm">
                  Fund Charge Details
                </h4>
                <SimpleTable
                  headings={[
                    "Date Charged",
                    "Transaction Ref",
                    "Fund / source",
                    "Budget ID",
                    "Quantity",
                    "Unit Cost",
                    "Value Charged",
                  ]}
                  rows={(detail?.fund_charges || []).map((row) => [
                    fmtDate(row.txn_date),
                    <span className="font-mono text-xs text-slate-500">
                      {row.transaction_ref}
                    </span>,
                    row.fund_name,
                    <span className="font-mono text-xs">{row.budget_id}</span>,
                    `${fmtNumber(row.qty)} ${item.unit}`,
                    money(row.unit_cost),
                    <span className="font-semibold text-slate-950 dark:text-white">
                      {money(row.value_charged)}
                    </span>,
                  ])}
                />
              </div>
            </div>
          )}

          {activeTab === "beneficiaries" && (
            <SimpleTable
              headings={[
                "Beneficiary Name",
                "Beneficiary ID",
                "Total Qty Distributed",
                "Total Value",
                "No. of Issues",
                "Last Issued",
                "Purpose",
              ]}
              rows={(detail?.beneficiaries || []).map((row) => [
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {row.beneficiary_name}
                </span>,
                <span className="font-mono text-xs">
                  {row.beneficiary_code}
                </span>,
                `${fmtNumber(row.total_qty)} ${item.unit}`,
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {money(row.total_value)}
                </span>,
                row.issue_count,
                fmtDate(row.last_issued),
                row.purpose,
              ])}
            />
          )}

          {activeTab === "donors" && (
            <SimpleTable
              headings={[
                "Donor Name",
                "Total Qty Donated",
                "No. of Donations",
                "Last Donation Date",
                "Linked Donation ID",
              ]}
              rows={(detail?.donors || []).map((row) => [
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {row.donor_name}
                </span>,
                `${fmtNumber(row.total_donated)} ${item.unit}`,
                row.donation_count,
                fmtDate(row.last_donation_date),
                <span className="font-mono text-xs">
                  {row.linked_donation_id}
                </span>,
              ])}
            />
          )}

          {activeTab === "projects" && (
            <SimpleTable
              headings={[
                "Project Name",
                "Project ID",
                "Total Qty Utilized",
                "No. of Issues",
                "Linked Budget",
                "Last Issue Date",
              ]}
              rows={(detail?.projects || []).map((row) => [
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {row.project_name}
                </span>,
                <span className="font-mono text-xs font-bold text-primary">
                  {row.project_code || row.project_id}
                </span>,
                `${fmtNumber(row.total_qty_used)} ${item.unit}`,
                row.issue_count,
                row.budget_category || row.budget_id,
                fmtDate(row.last_issue_date),
              ])}
            />
          )}

          {activeTab === "adjustments" && (
            <SimpleTable
              headings={[
                "Adjustment ID",
                "Date",
                "Adjustment Type",
                "Qty Change",
                "Value Impact",
                "Reason",
                "Adjusted By",
                "Remarks",
              ]}
              rows={(detail?.adjustments || []).map((row: any) => [
                <span className="font-mono font-semibold">ADJ-{row.id}</span>,
                fmtDate(row.adjustment_date),
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${row.adjustment_type === "Surplus" || row.qty_change > 0
                      ? "bg-success/10 text-success"
                      : "bg-danger/10 text-danger"
                    }`}
                >
                  {row.adjustment_type}
                </span>,
                <span
                  className={`font-bold ${row.qty_change > 0 ? "text-success" : "text-danger"}`}
                >
                  {row.qty_change > 0 ? "+" : ""}
                  {fmtNumber(row.qty_change)} {item.unit}
                </span>,
                <span
                  className={`font-bold ${row.qty_change > 0 ? "text-success" : "text-danger"}`}
                >
                  {money(row.value_impact)}
                </span>,
                row.reason,
                row.adjusted_by,
                row.remarks,
              ])}
            />
          )}

          {activeTab === "audit" && (
            <SimpleTable
              headings={[
                "Audit ID",
                "Audit Date",
                "Auditor",
                "System Qty",
                "Counted Qty",
                "Variance",
                "Audit Status",
                "Remarks",
              ]}
              rows={(detail?.audit_history || []).map((row: any) => [
                <span className="font-mono font-semibold">AUD-{row.id}</span>,
                fmtDate(row.audit_date),
                row.auditor_name,
                `${fmtNumber(row.system_qty)} ${item.unit}`,
                `${fmtNumber(row.counted_qty)} ${item.unit}`,
                <span
                  className={`font-bold ${Number(row.variance) === 0 ? "text-slate-500" : Number(row.variance) > 0 ? "text-success" : "text-danger"}`}
                >
                  {Number(row.variance) > 0 ? "+" : ""}
                  {fmtNumber(row.variance)} {item.unit}
                </span>,
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${row.audit_status === "Reconciled" ||
                      row.audit_status === "Completed"
                      ? "bg-success/10 text-success"
                      : row.audit_status === "Pending"
                        ? "bg-warning/10 text-warning"
                        : "bg-danger/10 text-danger"
                    }`}
                >
                  {row.audit_status}
                </span>,
                row.remarks,
              ])}
            />
          )}

          {activeTab === "documents" && (
            <div className="p-5">
              {detail?.documents && detail.documents.length > 0 ? (
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {detail.documents.map((doc: any, index: number) => (
                    <DocumentCard key={index} document={doc} />
                  ))}
                </div>
              ) : (
                <div className="py-12 text-center text-slate-400">
                  <i className="mgc_inbox_line text-4xl block mb-2 opacity-50" />
                  No documents uploaded for this stock item.
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StockItemDetailPage;
