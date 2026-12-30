import { useState, useEffect, useMemo, useRef } from "react";
import { PageBreadcrumb } from "@/components";
import { useProjectReports } from "./useProjectReports";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const SearchableDropdown = ({ label, value, onChange, options, allLabel }: {
  label: string; value: string; onChange: (v: string) => void;
  options: string[]; allLabel: string;
}) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const handler = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);
  const filtered = options.filter(o => o.toLowerCase().includes(search.toLowerCase()));
  const displayLabel = value === "all" ? allLabel : value;
  return (
    <div ref={ref} className="relative">
      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{label}</label>
      <div
        className="form-input text-sm w-[220px] flex items-center justify-between cursor-pointer select-none"
        onClick={() => { setOpen(o => !o); setSearch(""); }}
      >
        <span className={value === "all" ? "text-slate-400" : ""}>{displayLabel}</span>
        <i className={`mgc_down_line text-slate-400 text-xs transition-transform ${open ? "rotate-180" : ""}`} />
      </div>
      {open && (
        <div className="absolute z-50 mt-1 w-[260px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg">
          <div className="p-2 border-b border-slate-100 dark:border-slate-700">
            <input autoFocus type="text" className="form-input w-full text-xs py-1" placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)} onClick={e => e.stopPropagation()} />
          </div>
          <ul className="max-h-52 overflow-y-auto py-1">
            <li className={`px-3 py-2 text-sm cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800 ${value === "all" ? "text-primary font-medium" : "text-slate-500"}`} onClick={() => { onChange("all"); setOpen(false); }}>{allLabel}</li>
            {filtered.map(o => (
              <li key={o} className={`px-3 py-2 text-sm cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800 ${value === o ? "text-primary font-medium" : "text-slate-700 dark:text-slate-300"}`} onClick={() => { onChange(o); setOpen(false); }}>{o}</li>
            ))}
            {filtered.length === 0 && <li className="px-3 py-2 text-xs text-slate-400 text-center">No results</li>}
          </ul>
        </div>
      )}
    </div>
  );
};

const REPORT_TYPES = [
  { value: "project_register",       label: "Project Register" },
  { value: "projects_status",        label: "Projects Status" },
  { value: "projects_type",          label: "Projects Type" },
  { value: "projects_category",      label: "Projects Category" },
  { value: "active_projects",        label: "Active Projects" },
  { value: "project_team_allocation",label: "Project Team Allocation" },
  { value: "project_expense",        label: "Project Expense" },
  { value: "expense_category",       label: "Expense Category" },
  { value: "milestone_progress",     label: "Milestone Progress" },
  { value: "project_beneficiary",    label: "Project Beneficiary" },
  { value: "project_stock_issue",    label: "Project Stock Issue" },
  { value: "stock_consumption",      label: "Stock Consumption" },
  { value: "project_document",       label: "Project Document" },
  { value: "project_monetary_utilization", label: "Project Monetary Utilization" },
  { value: "project_stock_utilization",    label: "Project Stock Utilization" },
];

const PROJECT_FILTER_REPORTS = [
  "project_team_allocation", "project_expense", "milestone_progress",
  "project_beneficiary", "project_stock_issue", "stock_consumption", "project_document",
  "project_monetary_utilization", "project_stock_utilization",
];

const PAGE_SIZE = 10;

const paginationPages = (totalPages: number, currentPage: number): (number | string)[] => {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
  if (currentPage <= 4) return [1, 2, 3, 4, 5, "...", totalPages];
  if (currentPage >= totalPages - 3) return [1, "...", totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
  return [1, "...", currentPage - 1, currentPage, currentPage + 1, "...", totalPages];
};

const DATE_KEYS = /date|time|_at|_on/i;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}(T|\s)/;
const fmtCell = (h: string, v: unknown): string => {
  if (v == null || v === "") return "—";
  const s = String(v);
  if (DATE_KEYS.test(h) && ISO_DATE.test(s)) {
    try {
      return new Date(s).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
    } catch { return s; }
  }
  return s;
};

const getDefaultDates = () => {
  const now = new Date();
  const startYear = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
  return {
    fromDate: `${startYear}-04-01`,
    toDate: now.toISOString().split("T")[0],
  };
};

const SUB_TYPE_REPORTS = ["project_monetary_utilization", "project_stock_utilization"];

const FUND_SUB_TYPES = [
  { value: "All",      label: "All Funds" },
  { value: "Reserved", label: "Reserved / Project-Specific Fund" },
  { value: "General",  label: "General Fund" },
];
const STOCK_SUB_TYPES = [
  { value: "All",      label: "All Stock" },
  { value: "Reserved", label: "Reserved / Project-Specific Stock" },
];

const ProjectsReports = () => {
  const { fromDate: defaultFrom, toDate: defaultTo } = useMemo(() => getDefaultDates(), []);
  const [selectedReport, setSelectedReport] = useState(REPORT_TYPES[0].value);
  const [fromDate, setFromDate] = useState(defaultFrom);
  const [toDate, setToDate] = useState(defaultTo);
  const [selectedProject, setSelectedProject] = useState("all");
  const [selectedSubType, setSelectedSubType] = useState("All");
  const [currentPage, setCurrentPage] = useState(1);

  const { data, loading, fetchReport } = useProjectReports();

  useEffect(() => {
    fetchReport({ reportType: selectedReport, fyStart: fromDate, fyEnd: toDate, subType: selectedSubType });
    setSelectedProject("all");
    setCurrentPage(1);
  }, [selectedReport, fromDate, toDate, selectedSubType, fetchReport]);

  useEffect(() => { setCurrentPage(1); }, [selectedProject]);

  // Reset subType when switching away from utilization reports
  useEffect(() => {
    if (!SUB_TYPE_REPORTS.includes(selectedReport)) setSelectedSubType("All");
  }, [selectedReport]);

  const projectNames = useMemo(() => {
    if (!PROJECT_FILTER_REPORTS.includes(selectedReport)) return [];
    const names = Array.from(new Set(data.map((row: any) => row.project_name || row["Project"] || row["Project Name"]).filter(Boolean)));
    return (names as string[]).sort();
  }, [data, selectedReport]);

  const filteredData = useMemo(() => {
    if (!PROJECT_FILTER_REPORTS.includes(selectedReport) || selectedProject === "all") return data;
    return data.filter((row: any) => (row.project_name || row["Project"] || row["Project Name"]) === selectedProject);
  }, [data, selectedReport, selectedProject]);

  const totalPages = Math.max(1, Math.ceil(filteredData.length / PAGE_SIZE));
  const pagedData = useMemo(() => filteredData.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE), [filteredData, currentPage]);
  const headers = filteredData.length > 0 ? Object.keys(filteredData[0]) : [];

  const handleExportExcel = () => {
    if (!filteredData.length) return;
    const ws = XLSX.utils.json_to_sheet(filteredData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Report");
    XLSX.writeFile(wb, `${selectedReport}_report.xlsx`);
  };

  const handleExportPDF = () => {
    if (!filteredData.length) return;
    const doc = new jsPDF("landscape");
    const label = REPORT_TYPES.find(r => r.value === selectedReport)?.label;
    doc.text(`${label} Report`, 14, 15);
    autoTable(doc, {
      head: [headers.map(h => h.replace(/_/g, " ").toUpperCase())],
      body: filteredData.map((row: any) => headers.map(h => row[h] != null ? String(row[h]) : "")),
      startY: 20,
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: { fillColor: [79, 70, 229] },
    });
    doc.save(`${selectedReport}_report.pdf`);
  };

  const showProjectFilter = PROJECT_FILTER_REPORTS.includes(selectedReport);
  const showSubTypeFilter = SUB_TYPE_REPORTS.includes(selectedReport);
  const subTypeOptions = selectedReport === "project_monetary_utilization" ? FUND_SUB_TYPES : STOCK_SUB_TYPES;

  return (
    <>
      <PageBreadcrumb title="Projects Reports" name="Projects Reports" breadCrumbItems={["Apps", "Projects", "Reports"]} />

      {/* Filters */}
      <div className="card p-5 mb-5">
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">From Date</label>
            <input type="date" className="form-input text-sm" value={fromDate} onChange={e => setFromDate(e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">To Date</label>
            <input type="date" className="form-input text-sm" value={toDate} onChange={e => setToDate(e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Report Type</label>
            <select className="form-select text-sm w-[220px]" value={selectedReport} onChange={e => { setSelectedReport(e.target.value); setCurrentPage(1); }}>
              {REPORT_TYPES.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
            </select>
          </div>
          {showSubTypeFilter && (
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                {selectedReport === "project_monetary_utilization" ? "Fund Type" : "Stock Type"}
              </label>
              <select
                className="form-select text-sm w-[260px]"
                value={selectedSubType}
                onChange={e => { setSelectedSubType(e.target.value); setCurrentPage(1); }}
              >
                {subTypeOptions.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
              </select>
            </div>
          )}
          {showProjectFilter && projectNames.length > 0 && (
            <SearchableDropdown
              label="Filter by Project"
              value={selectedProject}
              onChange={v => { setSelectedProject(v); setCurrentPage(1); }}
              options={projectNames}
              allLabel="All Projects"
            />
          )}
        </div>
      </div>

      {/* Table Card */}
      <div className="card">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-700">
          <div>
            <h4 className="text-base font-semibold text-slate-800 dark:text-white">
              {REPORT_TYPES.find(r => r.value === selectedReport)?.label}
            </h4>
            <p className="text-xs text-slate-400 mt-0.5">{filteredData.length} record{filteredData.length !== 1 ? "s" : ""} found</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => window.print()} className="btn btn-sm bg-secondary text-white flex items-center gap-1">
              <i className="mgc_print_line text-base" /> Print
            </button>
            <button onClick={handleExportExcel} disabled={!filteredData.length} className="btn btn-sm bg-success text-white flex items-center gap-1 disabled:opacity-40">
              <i className="mgc_file_excel_line text-base" /> Excel
            </button>
            <button onClick={handleExportPDF} disabled={!filteredData.length} className="btn btn-sm bg-danger text-white flex items-center gap-1 disabled:opacity-40">
              <i className="mgc_file_pdf_line text-base" /> PDF
            </button>
          </div>
        </div>

        <div id="printable-report" className="overflow-x-auto">
          {loading ? (
            <div className="flex items-center justify-center py-20 text-slate-400">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mr-3" />
              Loading report data...
            </div>
          ) : filteredData.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-slate-400">
              <i className="mgc_document_line text-4xl mb-3" />
              <p className="text-base font-medium">No data for selected period</p>
              <p className="text-sm">Try adjusting the date range or report type</p>
            </div>
          ) : (
            <table className="w-full min-w-[600px] text-sm text-left">
              <thead className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider w-10">#</th>
                  {headers.map(h => (
                    <th key={h} className="px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">
                      {h.replace(/_/g, " ")}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                {pagedData.map((row: any, idx: number) => (
                  <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-900/50 transition-colors">
                    <td className="px-4 py-3 text-slate-400 dark:text-slate-500 text-xs">{(currentPage - 1) * PAGE_SIZE + idx + 1}</td>
                    {headers.map(h => (
                      <td key={h} className="px-4 py-3 text-slate-700 dark:text-slate-300 whitespace-nowrap max-w-[260px] overflow-hidden text-ellipsis" title={row[h] != null ? String(row[h]) : ""}>
                        {fmtCell(h, row[h])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination */}
        {!loading && filteredData.length > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 py-4 px-6 bg-gray-50 dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 rounded-b-xl">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Showing <span className="font-medium text-gray-900 dark:text-gray-100">{(currentPage - 1) * PAGE_SIZE + 1}</span> to{" "}
              <span className="font-medium text-gray-900 dark:text-gray-100">{Math.min(currentPage * PAGE_SIZE, filteredData.length)}</span> of{" "}
              <span className="font-medium text-gray-900 dark:text-gray-100">{filteredData.length}</span> results
            </p>
            <div className="flex items-center gap-1">
              <button onClick={() => setCurrentPage(1)} disabled={currentPage === 1} className="btn btn-sm px-2 disabled:opacity-40"><i className="mgc_arrow_left_double_line" /></button>
              <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1} className="btn btn-sm px-2 disabled:opacity-40"><i className="mgc_arrow_left_line" /></button>
              {paginationPages(totalPages, currentPage).map((p, i) =>
                p === "..." ? (
                  <span key={`e-${i}`} className="px-2 text-gray-400">…</span>
                ) : (
                  <button key={`pg-${p}`} onClick={() => setCurrentPage(Number(p))} className={`btn btn-sm px-3 ${currentPage === p ? "bg-primary text-white" : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300"}`}>{p}</button>
                )
              )}
              <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages} className="btn btn-sm px-2 disabled:opacity-40"><i className="mgc_arrow_right_line" /></button>
              <button onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages} className="btn btn-sm px-2 disabled:opacity-40"><i className="mgc_arrow_right_double_line" /></button>
            </div>
          </div>
        )}
      </div>

      <style>{`
        @media print {
          body * { visibility: hidden; }
          #printable-report, #printable-report * { visibility: visible; }
          #printable-report { position: absolute; left: 0; top: 0; width: 100%; }
          #printable-report table { table-layout: auto !important; width: 100% !important; }
          #printable-report td, #printable-report th { white-space: normal !important; word-break: break-word !important; }
        }
      `}</style>
    </>
  );
};

export default ProjectsReports;
