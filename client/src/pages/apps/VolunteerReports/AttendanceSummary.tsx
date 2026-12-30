import React, { useEffect, useMemo, useState } from 'react';
import { PageBreadcrumb, PaginationControls } from '../../../components';
import { API } from '@/config';
import { format } from 'date-fns';

const formatDisplayDate = (value?: string): string => {
  if (!value) return '-';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : format(date, 'dd MMM yyyy');
};

export default function AttendanceSummary(): JSX.Element {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [reportMonth, setReportMonth] = useState<string>(() => format(new Date(), 'yyyy-MM'));
  const [searchFilter, setSearchFilter] = useState<string>('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [year, month] = reportMonth.split('-').map(Number);

      const [volunteerRes, attendanceRes] = await Promise.all([
        API.get('/volunteer'),
        API.get('/volunteer-attendance/reports', {
          params: {
            year,
            month,
          },
        }),
      ]);

      const volunteerIds = new Set(
        (volunteerRes.data?.data || []).map((v: any) => Number(v.user_id ?? v.id ?? 0)),
      );

      const mappedRows = (attendanceRes.data?.data || [])
        .map((row: any) => ({
          ...row,
          role: row.role || row.role_name || row.designation || row.user_role || row.role_label || 'Volunteer',
        }))
        .filter((row: any) => volunteerIds.has(Number(row.id)));
      setRows(mappedRows);
      setCurrentPage(1);
    } catch (err) {
      console.error('Failed to fetch attendance summary', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredRows = useMemo(() => rows.filter((row) => {
    if (!searchFilter.trim()) return true;
    return String(row.name || '').toLowerCase().includes(searchFilter.toLowerCase());
  }), [rows, searchFilter]);

  const exportCSV = () => {
    if (!filteredRows.length) return;
    const headers = ['Name', 'Role', 'Working Days', 'Present', 'Absent', 'Leave', 'WFH', 'Attendance %', 'Avg Hours'];
    const csv = [headers.join(',')].concat(filteredRows.map((r) => [
      `"${(r.name || '').replace(/"/g, '""')}"`,
      `"${(r.role || '').replace(/"/g, '""')}"`,
      r.working_days || 0,
      r.present || 0,
      r.absent || 0,
      r.leave || 0,
      r.wfh || 0,
      `"${r.attendance_rate || ''}"`,
      `"${r.avg_hours || ''}"`,
    ]).join(',')).join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attendance_summary_${reportMonth}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <PageBreadcrumb title="Attendance Summary" name="Reports" breadCrumbItems={["Apps", "Volunteers", "Attendance Summary"]} />

      <div className="card mb-6 p-6">
        <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4 mb-4">
          <div>
            <h4 className="card-title">Attendance Summary</h4>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={exportCSV} disabled={loading || filteredRows.length === 0} className="btn bg-green-600 text-white">Export CSV</button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
          <div>
            <label className="mb-2 block">Month</label>
            <input type="month" value={reportMonth} onChange={(e) => setReportMonth(e.target.value)} className="form-input w-full" />
          </div>
          <div>
            <label className="mb-2 block">Volunteer Name</label>
            <input type="text" value={searchFilter} onChange={(e) => setSearchFilter(e.target.value)} className="form-input w-full" placeholder="Search by name" />
          </div>
          <div className="flex gap-2 md:col-span-3">
            <button onClick={fetchData} className="btn bg-primary text-white w-full md:w-auto">Generate</button>
          </div>
        </div>
      </div>

      <div className="card min-h-[200px]">
        <div className="overflow-x-auto w-full">
          <table className="w-full table-fixed divide-y divide-gray-300 text-sm">
            <thead className="bg-slate-300 bg-opacity-20 text-gray-900 uppercase text-xs tracking-wider">
              <tr>
                <th className="px-6 py-4 text-left font-semibold">S.No</th>
                <th className="px-6 py-4 text-left font-semibold">Name</th>
                <th className="px-6 py-4 text-left font-semibold">Role</th>
                <th className="px-6 py-4 text-left font-semibold">Working Days</th>
                <th className="px-6 py-4 text-left font-semibold">Present</th>
                <th className="px-6 py-4 text-left font-semibold">Absent</th>
                <th className="px-6 py-4 text-left font-semibold">Leave</th>
                <th className="px-6 py-4 text-left font-semibold">WFH</th>
                <th className="px-6 py-4 text-left font-semibold">Attendance %</th>
                <th className="px-6 py-4 text-left font-semibold">Avg Hours</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredRows.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage).map((row, idx) => (
                <tr key={row.id || idx} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 text-gray-500">{(currentPage - 1) * itemsPerPage + idx + 1}</td>
                  <td className="px-6 py-4 font-medium text-gray-900">{row.name}</td>
                  <td className="px-6 py-4 text-gray-500">{row.role}</td>
                  <td className="px-6 py-4 text-gray-500">{row.working_days}</td>
                  <td className="px-6 py-4 text-gray-500">{row.present}</td>
                  <td className="px-6 py-4 text-gray-500">{row.absent}</td>
                  <td className="px-6 py-4 text-gray-500">{row.leave}</td>
                  <td className="px-6 py-4 text-gray-500">{row.wfh}</td>
                  <td className="px-6 py-4 text-gray-500">{row.attendance_rate}</td>
                  <td className="px-6 py-4 text-gray-500">{row.avg_hours}</td>
                </tr>
              ))}
              {filteredRows.length === 0 && (
                <tr><td colSpan={10} className="px-6 py-8 text-center text-gray-500">No summary records found.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <PaginationControls
          currentPage={currentPage}
          totalPages={Math.ceil(filteredRows.length / itemsPerPage)}
          startIndex={(currentPage - 1) * itemsPerPage}
          totalItems={filteredRows.length}
          itemsPerPage={itemsPerPage}
          onPageChange={setCurrentPage}
        />
      </div>
    </div>
  );
}
