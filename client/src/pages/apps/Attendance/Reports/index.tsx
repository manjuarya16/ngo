import { useState, useEffect, useMemo, useRef } from "react";
import { PageBreadcrumb } from "@/components";
import API from "@/config";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const SearchableDropdown = ({ label, value, onChange, options }: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { id: number; name: string }[];
}) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const handler = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);
  const filtered = options.filter(o => o.name.toLowerCase().includes(search.toLowerCase()));
  const selectedName = value ? options.find(o => String(o.id) === value)?.name : null;
  return (
    <div ref={ref} className="relative">
      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{label}</label>
      <div
        className="form-input w-full text-sm flex items-center justify-between cursor-pointer select-none"
        onClick={() => { setOpen(o => !o); setSearch(""); }}
      >
        <span className={!selectedName ? "text-slate-400" : ""}>{selectedName ?? "— All Users —"}</span>
        <i className={`mgc_down_line text-slate-400 text-xs transition-transform ${open ? "rotate-180" : ""}`} />
      </div>
      {open && (
        <div className="absolute z-50 mt-1 w-full min-w-[220px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg">
          <div className="p-2 border-b border-slate-100 dark:border-slate-700">
            <input autoFocus type="text" className="form-input w-full text-xs py-1" placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)} onClick={e => e.stopPropagation()} />
          </div>
          <ul className="max-h-52 overflow-y-auto py-1">
            <li className={`px-3 py-2 text-sm cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800 ${!value ? "text-primary font-medium" : "text-slate-500"}`} onClick={() => { onChange(""); setOpen(false); }}>— All Users —</li>
            {filtered.map(o => (
              <li key={o.id} className={`px-3 py-2 text-sm cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800 ${value === String(o.id) ? "text-primary font-medium" : "text-slate-700 dark:text-slate-300"}`} onClick={() => { onChange(String(o.id)); setOpen(false); }}>{o.name}</li>
            ))}
            {filtered.length === 0 && <li className="px-3 py-2 text-xs text-slate-400 text-center">No results</li>}
          </ul>
        </div>
      )}
    </div>
  );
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

const REPORT_TYPES = [
  { value: "attendance_daily", label: "Daily Attendance Report" },
  { value: "attendance_monthly_summary", label: "Monthly Attendance Summary" },
  { value: "attendance_late_early", label: "Late Arrival Report" },
  { value: "attendance_leave_balance", label: "Leave & OD Balance Report" },
];

const PAGE_SIZE = 10;

const paginationPages = (totalPages: number, currentPage: number): (number | string)[] => {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
  if (currentPage <= 4) return [1, 2, 3, 4, 5, "...", totalPages];
  if (currentPage >= totalPages - 3) return [1, "...", totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
  return [1, "...", currentPage - 1, currentPage, currentPage + 1, "...", totalPages];
};

const getDefaultDates = () => {
  const currentDate = new Date();
  const currentYear = currentDate.getFullYear();
  const currentMonth = currentDate.getMonth();
  const startYear = currentMonth >= 3 ? currentYear : currentYear - 1;
  const fromDate = `${startYear}-04-01`;
  const tzOffset = currentDate.getTimezoneOffset() * 60000;
  const toDate = new Date(currentDate.getTime() - tzOffset).toISOString().slice(0, 10);
  const today = toDate;
  const currentMonthStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`;
  return { fromDate, toDate, today, currentMonthStr };
};

export default function AttendanceReports() {
  const [selectedReport, setSelectedReport] = useState(REPORT_TYPES[0].value);
  const { fromDate: defaultFrom, toDate: defaultTo, today: defaultToday, currentMonthStr: defaultMonth } = useMemo(() => getDefaultDates(), []);
  const [fromDate, setFromDate] = useState(defaultFrom);
  const [toDate, setToDate] = useState(defaultTo);
  const [selectedDay, setSelectedDay] = useState(defaultToday);
  const [selectedMonth, setSelectedMonth] = useState(defaultMonth);
  const [selectedUserId, setSelectedUserId] = useState<string>("");
  const [users, setUsers] = useState<{ id: number; name: string }[]>([]);
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  // Load active users for the filter dropdown
  useEffect(() => {
    API.get("/volunteer-attendance/salary/assignable-users")
      .then((res) => {
        const rows = Array.isArray(res.data?.data) ? res.data.data : [];
        const sorted = rows
          .map((u: any) => ({ id: u.user_id, name: u.user_name || `User #${u.user_id}` }))
          .sort((a: any, b: any) => a.name.localeCompare(b.name));
        setUsers(sorted);
      })
      .catch(() => setUsers([]));
  }, []);

  const fetchReport = async (reportType: string, from: string, to: string, userId: string) => {
    setLoading(true);
    try {
      const params: Record<string, any> = { report_type: reportType, fy_start: from, fy_end: to };
      if (userId) params.user_id = userId;
      const res = await API.get("/dashboard/reports/attendance", { params });
      setData(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error(err);
      setData([]);
    } finally {
      setLoading(false);
    }
  };

  // Compute effective from/to based on report type
  const effectiveDates = useMemo(() => {
    if (selectedReport === "attendance_daily") {
      return { from: selectedDay, to: selectedDay };
    }
    if (selectedReport === "attendance_monthly_summary") {
      const [y, m] = selectedMonth.split("-").map(Number);
      const firstDay = `${y}-${String(m).padStart(2, "0")}-01`;
      const lastDay = new Date(y, m, 0).getDate();
      const lastDate = `${y}-${String(m).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
      return { from: firstDay, to: lastDate };
    }
    return { from: fromDate, to: toDate };
  }, [selectedReport, selectedDay, selectedMonth, fromDate, toDate]);

  useEffect(() => {
    setCurrentPage(1);
    setSearch("");
    fetchReport(selectedReport, effectiveDates.from, effectiveDates.to, selectedUserId);
  }, [selectedReport, effectiveDates.from, effectiveDates.to, selectedUserId]);

  const filteredData = useMemo(() => {
    if (!search.trim()) return data;
    const q = search.toLowerCase();
    return data.filter((row) =>
      Object.values(row).some((v) => String(v || "").toLowerCase().includes(q))
    );
  }, [data, search]);

  const totalPages = Math.max(1, Math.ceil(filteredData.length / PAGE_SIZE));
  const pagedData = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredData.slice(start, start + PAGE_SIZE);
  }, [filteredData, currentPage]);

  const headers = filteredData.length > 0 ? Object.keys(filteredData[0]) : [];

  const handleExportExcel = () => {
    if (!filteredData.length) return;
    const ws = XLSX.utils.json_to_sheet(filteredData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Report");
    XLSX.writeFile(wb, `${selectedReport}.xlsx`);
  };

  const handleExportPDF = () => {
    if (!filteredData.length) return;
    const doc = new jsPDF({ orientation: "landscape" });
    const reportLabel = REPORT_TYPES.find((r) => r.value === selectedReport)?.label || selectedReport;
    const userName = selectedUserId
      ? users.find((u) => String(u.id) === selectedUserId)?.name || ""
      : "All Users";
    doc.setFontSize(14);
    doc.text(reportLabel, 14, 15);
    doc.setFontSize(10);
    doc.text(`Period: ${fromDate} to ${toDate}  |  ${userName}`, 14, 22);
    autoTable(doc, {
      head: [headers],
      body: filteredData.map((row) => headers.map((h) => row[h] ?? "")),
      startY: 28,
      styles: { fontSize: 7, cellPadding: 2 },
      headStyles: { fillColor: [6, 78, 59] },
    });
    doc.save(`${selectedReport}.pdf`);
  };

  const getStatusBadge = (value: string) => {
    const v = String(value || "").toLowerCase();
    if (["present", "full day", "on time"].some((s) => v.includes(s)))
      return "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400";
    if (["absent", "late"].some((s) => v.includes(s)))
      return "bg-rose-100 text-rose-800 dark:bg-rose-900/30 dark:text-rose-400";
    if (["leave"].some((s) => v.includes(s)))
      return "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400";
    if (["wfh", "remote"].some((s) => v.includes(s)))
      return "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400";
    return "";
  };

  const isStatusColumn = (header: string) =>
    ["status", "late status", "attendance rate"].some((k) => header.toLowerCase().includes(k));

  const selectedUserName = selectedUserId
    ? users.find((u) => String(u.id) === selectedUserId)?.name
    : null;

  return (
    <>
      <div className="print:hidden">
        <PageBreadcrumb title="Attendance Reports" name="Attendance Reports" breadCrumbItems={["Apps", "Attendance", "Reports"]} />
      </div>

      {/* Filters */}
      <div className="card p-5 mb-5 bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700 print:hidden">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 items-end">
          {/* Report Type */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Report Type</label>
            <select
              className="form-select w-full text-sm"
              value={selectedReport}
              onChange={(e) => { setSelectedReport(e.target.value); setCurrentPage(1); }}
            >
              {REPORT_TYPES.map((r) => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
          </div>

          {/* User Filter */}
          <div>
            <SearchableDropdown
              label="Employee / Volunteer"
              value={selectedUserId}
              onChange={v => { setSelectedUserId(v); setCurrentPage(1); }}
              options={users}
            />
          </div>

          {/* Date Filters - conditional based on report type */}
          {selectedReport === "attendance_daily" ? (
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Date</label>
              <input type="date" className="form-input w-full text-sm" value={selectedDay}
                onChange={(e) => { setSelectedDay(e.target.value); setCurrentPage(1); }} />
            </div>
          ) : selectedReport === "attendance_monthly_summary" ? (
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Month</label>
              <input type="month" className="form-input w-full text-sm" value={selectedMonth}
                onChange={(e) => { setSelectedMonth(e.target.value); setCurrentPage(1); }} />
            </div>
          ) : (
            <>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">From Date</label>
                <input type="date" className="form-input w-full text-sm" value={fromDate}
                  onChange={(e) => { setFromDate(e.target.value); setCurrentPage(1); }} />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">To Date</label>
                <input type="date" className="form-input w-full text-sm" value={toDate}
                  onChange={(e) => { setToDate(e.target.value); setCurrentPage(1); }} />
              </div>
            </>
          )}

          {/* Search */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Search in Results</label>
            <input
              type="text"
              className="form-input w-full text-sm"
              placeholder="Search..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }}
            />
          </div>
        </div>

        {/* Active filter badge */}
        {selectedUserName && (
          <div className="mt-3 flex items-center gap-2">
            <span className="text-xs text-slate-500 dark:text-slate-400">Filtered by:</span>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-teal-100 text-teal-800 dark:bg-teal-900/30 dark:text-teal-400">
              <i className="mgc_user_line text-xs" />
              {selectedUserName}
              <button
                onClick={() => { setSelectedUserId(""); setCurrentPage(1); }}
                className="ml-1 hover:text-teal-600"
              >
                ×
              </button>
            </span>
          </div>
        )}
      </div>

      {/* Report Table */}
      <div className="card bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700 print:shadow-none print:border-none print:bg-transparent">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-700">
          <div>
            <h4 className="text-base font-semibold text-slate-800 dark:text-white">
              {REPORT_TYPES.find((r) => r.value === selectedReport)?.label}
              {selectedUserName && (
                <span className="ml-2 text-sm font-normal text-slate-500 dark:text-slate-400">
                  — {selectedUserName}
                </span>
              )}
            </h4>
            <p className="text-xs text-slate-400 mt-0.5">{filteredData.length} record{filteredData.length !== 1 ? "s" : ""} found</p>
          </div>
          <div className="flex gap-2 print:hidden">
            <button onClick={() => window.print()} className="btn btn-sm bg-secondary text-white flex items-center gap-1">
              <i className="mgc_print_line text-base" /> Print
            </button>
            <button
              onClick={handleExportExcel}
              disabled={!filteredData.length}
              className="btn btn-sm bg-success text-white flex items-center gap-1 disabled:opacity-40"
            >
              <i className="mgc_file_excel_line text-base" />
              Excel
            </button>
            <button
              onClick={handleExportPDF}
              disabled={!filteredData.length}
              className="btn btn-sm bg-danger text-white flex items-center gap-1 disabled:opacity-40"
            >
              <i className="mgc_file_pdf_line text-base" />
              PDF
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto print:overflow-visible">
          {loading ? (
            <div className="flex items-center justify-center py-20 text-slate-400">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-500 mr-3" />
              Loading...
            </div>
          ) : filteredData.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-slate-400">
              <i className="mgc_document_line text-4xl mb-3" />
              <p className="text-base font-medium">No data for selected period</p>
              <p className="text-sm">Try adjusting the date range, user, or report type</p>
            </div>
          ) : (
            <table className="w-full min-w-[600px] text-sm text-left">
              <thead className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">#</th>
                  {headers.map((h) => (
                    <th key={h} className="px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                {pagedData.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-900/50 transition-colors">
                    <td className="px-4 py-3 text-slate-400 dark:text-slate-500 text-xs">
                      {(currentPage - 1) * PAGE_SIZE + idx + 1}
                    </td>
                    {headers.map((h) => {
                      const val = row[h] ?? null;
                      const badge = isStatusColumn(h) ? getStatusBadge(val) : "";
                      return (
                        <td key={h} className="px-4 py-3 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                          {badge ? (
                            <span className={`inline-flex px-2 py-0.5 rounded text-xs font-semibold ${badge}`}>{fmtCell(h, val)}</span>
                          ) : (
                            fmtCell(h, val)
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 py-4 px-6 bg-gray-50 dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 rounded-b-xl print:hidden">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Showing <span className="font-medium text-gray-900 dark:text-gray-100">{(currentPage - 1) * PAGE_SIZE + 1}</span> to{" "}
              <span className="font-medium text-gray-900 dark:text-gray-100">{Math.min(currentPage * PAGE_SIZE, filteredData.length)}</span> of{" "}
              <span className="font-medium text-gray-900 dark:text-gray-100">{filteredData.length}</span> results
            </p>
            <div className="flex items-center gap-1">
              <button onClick={() => setCurrentPage(1)} disabled={currentPage === 1} className="btn btn-sm px-2 disabled:opacity-40"><i className="mgc_arrow_left_double_line" /></button>
              <button onClick={() => setCurrentPage((p) => Math.max(1, p - 1))} disabled={currentPage === 1} className="btn btn-sm px-2 disabled:opacity-40"><i className="mgc_arrow_left_line" /></button>
              {paginationPages(totalPages, currentPage).map((p, i) =>
                p === "..." ? (
                  <span key={`e-${i}`} className="px-2 text-gray-400">…</span>
                ) : (
                  <button key={`pg-${p}`} onClick={() => setCurrentPage(Number(p))} className={`btn btn-sm px-3 ${currentPage === p ? "bg-primary text-white" : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300"}`}>{p}</button>
                )
              )}
              <button onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages} className="btn btn-sm px-2 disabled:opacity-40"><i className="mgc_arrow_right_line" /></button>
              <button onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages} className="btn btn-sm px-2 disabled:opacity-40"><i className="mgc_arrow_right_double_line" /></button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
