import React, { useEffect, useMemo, useState } from 'react';
import { PageBreadcrumb, PaginationControls } from '../../../components';
import { API } from '@/config';
import { format } from 'date-fns';

const getFinancialYearRange = (): { startDate: string; endDate: string } => {
  const now = new Date();
  const currentYear = now.getFullYear();
  const month = now.getMonth() + 1;
  const fyStartYear = month >= 4 ? currentYear : currentYear - 1;
  return { startDate: `${fyStartYear}-04-01`, endDate: format(now, 'yyyy-MM-dd') };
};

export default function VolunteerAssignments(): JSX.Element {
  const financialRange = getFinancialYearRange();
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [fromDateInput, setFromDateInput] = useState<string>(financialRange.startDate);
  const [toDateInput, setToDateInput] = useState<string>(financialRange.endDate);
  const [nameFilter, setNameFilter] = useState<string>('');
  const [priorityFilter, setPriorityFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;

  const STATUS_LABELS: Record<string, string> = {
    in_progress: 'In Progress',
    assigned: 'Assigned',
    completed: 'Completed',
    cancelled: 'Cancelled',
    pending: 'Pending',
    on_hold: 'On Hold',
  };

  const formatDisplayDate = (value?: string): string => {
    if (!value) return '-';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : format(date, 'dd MMM yyyy');
  };

  const statusOptions = useMemo(() => Array.from(
    new Set(rows.map((r: any) => (r.status || '').trim()).filter(Boolean)),
  ).sort((a, b) => (STATUS_LABELS[a.toLowerCase()] || a).localeCompare(STATUS_LABELS[b.toLowerCase()] || b)), [rows]);

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await API.get('/volunteer-task');
      setRows(res.data?.data || []);
      setCurrentPage(1);
    } catch (err) { console.error('Failed to fetch tasks', err); }
    finally { setLoading(false); }
  };

  const resetFilters = () => {
    const defaultRange = getFinancialYearRange();
    setNameFilter('');
    setPriorityFilter('');
    setStatusFilter('');
    setFromDateInput(defaultRange.startDate);
    setToDateInput(defaultRange.endDate);
    setCurrentPage(1);
  };

  const filtered = rows.filter(r => {
    if (nameFilter && !(r.user_name || '').toLowerCase().includes(nameFilter.toLowerCase())) return false;
    if (priorityFilter && String(r.priority) !== String(priorityFilter)) return false;
    if (statusFilter && String((r.status || '')).toLowerCase() !== statusFilter.toLowerCase()) return false;
    const d = r.task_start_date || r.due_date || r.task_date;
    if (fromDateInput && d && new Date(d) < new Date(fromDateInput)) return false;
    if (toDateInput && d && new Date(d) > new Date(toDateInput)) return false;
    return true;
  });

  const exportCSV = () => {
    if (!filtered.length) return;
    const headers = ['Volunteer', 'Task', 'Priority', 'Start Date', 'Due Date', 'Status'];
    const rowsCsv = filtered.map(r => [
      `"${(r.user_name || '').replace(/"/g, '""')}"`,
      `"${(r.task_title || '').replace(/"/g, '""')}"`,
      r.priority || '',
      `"${formatDisplayDate(r.task_start_date)}"`,
      `"${formatDisplayDate(r.due_date)}"`,
      `"${(STATUS_LABELS[String(r.status || '').toLowerCase()] || r.status || '').replace(/"/g, '""')}"`
    ].join(','));
    const csv = [headers.join(','), ...rowsCsv].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `volunteer_tasks_${fromDateInput}_to_${toDateInput}.csv`; a.click(); URL.revokeObjectURL(url);
  };

  return (
    <div>
      <PageBreadcrumb title="Volunteer Task Report" name="Reports" breadCrumbItems={["Apps", "Volunteers", "Task Report"]} />

      <div className="card mb-6 p-6">
        <div className="flex justify-between items-center mb-4">
          <h4 className="card-title">Filters & Options</h4>
          <div>
            <button onClick={exportCSV} disabled={loading || filtered.length === 0} className="btn bg-green-600 text-white">Export CSV</button>
          </div>
        </div>
        <div className="flex gap-3 items-end">
          <div>
            <label className="mb-2 block">Volunteer Name</label>
            <input type="text" value={nameFilter} onChange={e => setNameFilter(e.target.value)} className="form-input" placeholder="Name" />
          </div>
          <div>
            <label className="mb-2 block">Priority</label>
            <select value={priorityFilter} onChange={e => setPriorityFilter(e.target.value)} className="form-select w-40">
              <option value="">All</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
          <div>
            <label className="mb-2 block">Status</label>
            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="form-select w-40">
              <option value="">All</option>
              {statusOptions.map(status => <option key={status} value={status}>{status}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-2 block">From</label>
            <input type="date" value={fromDateInput} onChange={e => setFromDateInput(e.target.value)} className="form-input" />
          </div>
          <div>
            <label className="mb-2 block">To</label>
            <input type="date" value={toDateInput} onChange={e => setToDateInput(e.target.value)} className="form-input" />
          </div>
          <div className="flex gap-2">
            <button onClick={resetFilters} className="btn bg-gray-200 text-gray-800">Reset Filter</button>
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
                <th className="px-6 py-4 text-left font-semibold">Task</th>
                <th className="px-6 py-4 text-left font-semibold">Priority</th>
                <th className="px-6 py-4 text-left font-semibold">Start</th>
                <th className="px-6 py-4 text-left font-semibold">Due</th>
                <th className="px-6 py-4 text-left font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filtered.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage).map((a, idx) => (
                <tr key={a.id || idx} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 text-gray-500">{(currentPage - 1) * itemsPerPage + idx + 1}</td>
                  <td className="px-6 py-4 font-medium text-gray-900">{a.user_name}</td>
                  <td className="px-6 py-4 text-gray-500">{a.task_title}</td>
                  <td className="px-6 py-4 text-gray-500">{a.priority}</td>
                  <td className="px-6 py-4 text-gray-500">{formatDisplayDate(a.task_start_date)}</td>
                  <td className="px-6 py-4 text-gray-500">{formatDisplayDate(a.due_date)}</td>
                  <td className="px-6 py-4 text-gray-500">{STATUS_LABELS[String(a.status || '').toLowerCase()] || a.status}</td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={7} className="px-6 py-8 text-center text-gray-500">No tasks found.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <PaginationControls
          currentPage={currentPage}
          totalPages={Math.ceil(filtered.length / itemsPerPage)}
          startIndex={(currentPage - 1) * itemsPerPage}
          totalItems={filtered.length}
          itemsOnPage={Math.min(itemsPerPage, filtered.length - (currentPage - 1) * itemsPerPage)}
          onPageChange={setCurrentPage}
        />
      </div>
    </div>
  );
}
