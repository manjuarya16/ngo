import React, { useEffect, useMemo, useState } from 'react';
import { PageBreadcrumb, PaginationControls } from '../../../components';
import { API } from '@/config';
import { format } from 'date-fns';

const formatDisplayDate = (value?: string): string => {
  if (!value) return '-';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : format(date, 'dd MMM yyyy');
};

const statusLabels: Record<string, string> = {
  full_day: 'Full Day',
  half_day: 'Half Day',
  first_half: 'First Half',
  second_half: 'Second Half',
  absent: 'Absent',
  leave: 'Leave',
  wfh: 'WFH',
};

const getStatusBadgeClass = (status?: string): string => {
  switch ((status || '').toLowerCase()) {
    case 'full_day':
      return 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300';
    case 'half_day':
    case 'first_half':
    case 'second_half':
      return 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300';
    case 'absent':
      return 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300';
    case 'leave':
      return 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300';
    case 'wfh':
      return 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300';
    default:
      return 'bg-slate-100 text-slate-700';
  }
};

export default function DailyLog(): JSX.Element {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [logDate, setLogDate] = useState<string>(() => format(new Date(), 'yyyy-MM-dd'));
  const [searchFilter, setSearchFilter] = useState<string>('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [year, month, day] = logDate.split('-').map(Number);
      const res = await API.get('/volunteer-attendance/admin', {
        params: { year, month, day },
      });
      setRows(res.data?.data || []);
      setCurrentPage(1);
    } catch (err) {
      console.error('Failed to fetch daily log', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredRows = useMemo(() => rows.filter((row) => {
    if (!searchFilter.trim()) return true;
    return String(row.user_name || '').toLowerCase().includes(searchFilter.toLowerCase());
  }), [rows, searchFilter]);

  const exportCSV = () => {
    if (!filteredRows.length) return;
    const headers = ['Volunteer', 'Date', 'Status', 'In Time', 'Out Time', 'Total Hours', 'Remarks'];
    const csv = [headers.join(',')].concat(filteredRows.map((r) => [
      `"${(r.user_name || '').replace(/"/g, '""')}"`,
      `"${formatDisplayDate(r.attendance_date)}"`,
      `"${(statusLabels[r.attendance_status] || r.attendance_status || '').replace(/"/g, '""')}"`,
      `"${(r.in_time || '').replace(/"/g, '""')}"`,
      `"${(r.out_time || '').replace(/"/g, '""')}"`,
      r.total_hours ?? '',
      `"${(r.remarks || '').replace(/"/g, '""')}"`,
    ]).join(',')).join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attendance_daily_log_${logDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <PageBreadcrumb title="Daily Attendance Log" name="Reports" breadCrumbItems={["Apps", "Volunteers", "Daily Log"]} />

      <div className="card mb-6 p-6">
        <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4 mb-4">
          <div>
            <h4 className="card-title">Daily Attendance Log</h4>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={exportCSV} disabled={loading || filteredRows.length === 0} className="btn bg-green-600 text-white">Export CSV</button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
          <div>
            <label className="mb-2 block">Date</label>
            <input type="date" value={logDate} onChange={(e) => setLogDate(e.target.value)} className="form-input w-full" />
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
                <th className="px-6 py-4 text-left font-semibold">Volunteer</th>
                <th className="px-6 py-4 text-left font-semibold">Date</th>
                <th className="px-6 py-4 text-left font-semibold">Status</th>
                <th className="px-6 py-4 text-left font-semibold">In Time</th>
                <th className="px-6 py-4 text-left font-semibold">Out Time</th>
                <th className="px-6 py-4 text-left font-semibold">Hours</th>
                <th className="px-6 py-4 text-left font-semibold">Remarks</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredRows.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage).map((row, idx) => (
                <tr key={row.id || idx} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 text-gray-500">{(currentPage - 1) * itemsPerPage + idx + 1}</td>
                  <td className="px-6 py-4 font-medium text-gray-900">{row.user_name}</td>
                  <td className="px-6 py-4 text-gray-500">{formatDisplayDate(row.attendance_date)}</td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${getStatusBadgeClass(row.attendance_status)}`}>
                      {statusLabels[row.attendance_status] || row.attendance_status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-gray-500">{row.in_time || '-'}</td>
                  <td className="px-6 py-4 text-gray-500">{row.out_time || '-'}</td>
                  <td className="px-6 py-4 text-gray-500">{row.total_hours ?? '-'}</td>
                  <td className="px-6 py-4 text-gray-500">{row.remarks || '-'}</td>
                </tr>
              ))}
              {filteredRows.length === 0 && (
                <tr><td colSpan={8} className="px-6 py-8 text-center text-gray-500">No attendance logs found.</td></tr>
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
