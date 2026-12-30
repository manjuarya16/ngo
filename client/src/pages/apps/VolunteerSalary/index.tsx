import React, { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { showSuccessAlert, showErrorAlert, showInfoAlert } from "@/utils/swalAlert";
import { PageBreadcrumb } from "@/components";
import { useAuthStore, useOrganizationStore } from "@/store";
import useRoleStore from "@/store/roleStore";
import { useVolunteerAttendanceStore } from "@/store/volunteerAttendanceStore";
import { CheckCircle, Clock, MinusCircle, Banknote, Wallet, Users } from "lucide-react";
import SalaryAssignmentsTab from "./SalaryAssignmentsTab";
import type {
  VolunteerSalary,
  VolunteerSalarySettings,
  OvertimeRecord,
} from "@/interface/volunteerAttendanceInterface";

// ─── Small helpers ────────────────────────────────────────────────────────────

const fmt = (n?: number | null) =>
  `₹${(n ?? 0).toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;

const fmtNum = (n?: number | null) =>
  (n ?? 0).toLocaleString("en-IN");

const today = new Date();
const CURRENT_MONTH = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;

const monthLabel = (m: string) => {
  if (!m) return "";
  const [y, mo] = m.split("-");
  const d = new Date(Number(y), Number(mo) - 1);
  return d.toLocaleString("en-IN", { month: "long", year: "numeric" });
};

const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const map: Record<string, string> = {
    paid: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400",
    pending: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400",
    hold: "bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-400",
    approved: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400",
    rejected: "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400",
  };
  return (
    <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold capitalize ${map[status] ?? map.pending}`}>
      {status}
    </span>
  );
};

// ─── Sub-tab: KPI cards ──────────────────────────────────────────────────────

const KpiCard: React.FC<{ label: string; value: string; icon: React.ReactNode; color: string }> = ({ label, value, icon, color }) => (
  <div className={`card p-5 flex items-center gap-4 border-l-4 ${color}`}>
    <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-white/70 dark:bg-gray-800/70 shadow-sm flex-shrink-0 ml-[-20px]">
      {icon}
    </div>
    <div>
      <p className="text-xs text-gray-500 dark:text-gray-400 font-medium uppercase ml-[-15px]">{label}</p>
      <p className="text-xl font-bold text-gray-800 dark:text-gray-100 mt-0.5 ml-[-15px]">{value}</p>
    </div>
  </div>
);

// ─── Sub-tab: Monthly Payroll ─────────────────────────────────────────────────

const PayrollTable: React.FC<{
  rows: VolunteerSalary[];
  onViewSlip: (r: VolunteerSalary) => void;
  selected: Set<number>;
  onToggle: (id: number) => void;
  onToggleAll: (ids: number[]) => void;
  isAdmin: boolean;
}> = ({ rows, onViewSlip, selected, onToggle, onToggleAll, isAdmin }) => {
  const eligibleIds = rows
    .filter((r) => r.status === "pending" && Number(r.net_pay || 0) > 0)
    .map((r) => Number(r.user_id));
  const allSelected = eligibleIds.length > 0 && eligibleIds.every((id) => selected.has(id));

  return (
    <div className="relative overflow-x-auto rounded-lg">
      <table className="w-full text-sm divide-y divide-gray-200 dark:divide-gray-700">
        <thead className="bg-gray-50 dark:bg-gray-800 text-xs uppercase tracking-wider text-gray-600 dark:text-gray-300">
          <tr>
            {isAdmin && (
              <th className="px-4 py-3 text-left w-10">
                <input
                  type="checkbox"
                  className="rounded border-gray-300 disabled:opacity-40"
                  checked={allSelected}
                  disabled={eligibleIds.length === 0}
                  onChange={() => onToggleAll(eligibleIds)}
                  title={eligibleIds.length === 0 ? "No eligible pending records with positive net pay" : "Select All Eligible"}
                />
              </th>
            )}
            {["Member", "Type", "Days Present", "OT Hrs", "Gross", "Deductions", "Net Pay", "Status", "Actions"].map((h) => (
              <th key={h} className={`px-4 py-3 text-left whitespace-nowrap ${h === "Actions" ? "text-right" : ""}`}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 dark:divide-gray-700 bg-white dark:bg-gray-900">
          {rows.length === 0 ? (
            <tr>
              <td colSpan={isAdmin ? 9 : 8} className="py-16 text-center text-gray-400 dark:text-gray-500">
                <i className="mgc_currency_line text-5xl block mb-3 opacity-30" />
                No payroll records found. Click "Calculate Salaries" to generate.
              </td>
            </tr>
          ) : rows.map((r) => {
            const isZeroPay = Number(r.net_pay || 0) <= 0;
            const isPending = r.status === "pending";
            return (
              <tr key={r.user_id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                {isAdmin && (
                  <td className="px-4 py-3">
                    {isPending ? (
                      <input
                        type="checkbox"
                        className="rounded border-gray-300 disabled:opacity-40"
                        checked={selected.has(Number(r.user_id))}
                        disabled={isZeroPay}
                        onChange={() => onToggle(Number(r.user_id))}
                        title={isZeroPay ? "Cannot disburse member with ₹0 Net Pay" : "Select for disbursement"}
                      />
                    ) : (
                      <span className="text-gray-300 dark:text-gray-600 text-xs">—</span>
                    )}
                  </td>
                )}
                <td className="px-4 py-3">
                  <div className="font-semibold text-gray-800 dark:text-gray-200 text-sm">{r.user_name}</div>
                  <div className="text-xs text-gray-400">{r.role_name}</div>
                </td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-0.5 text-xs rounded-full font-medium capitalize ${
                    r.user_type === "staff" ? "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400" :
                    r.user_type === "volunteer" ? "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-400" :
                    "bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-400"
                  }`}>
                    {r.user_type === "daily_wage" ? "Daily Wage" : r.user_type === "volunteer" ? "Volunteer" : "Staff"}
                  </span>
                </td>
                <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                  <div className="text-sm font-medium">{r.present_days}/{r.working_days}</div>
                  <div className="text-xs text-gray-400">{r.absent_days}A · {r.leave_days}L · {r.late_days}Late</div>
                </td>
                <td className="px-4 py-3 text-center">
                  {Number(r.overtime_hours) > 0 ? (
                    <span className="text-xs font-semibold text-orange-600 dark:text-orange-400">+{Number(r.overtime_hours).toFixed(2)}h</span>
                  ) : <span className="text-gray-400">—</span>}
                </td>
                <td className="px-4 py-3 font-medium text-gray-800 dark:text-gray-200">{fmt(r.gross_salary)}</td>
                <td className="px-4 py-3 text-rose-600 dark:text-rose-400 font-medium">-{fmt(r.total_deductions)}</td>
                <td className="px-4 py-3">
                  <span className={`font-bold ${isZeroPay ? "text-gray-400" : "text-emerald-700 dark:text-emerald-400"}`}>
                    {fmt(r.net_pay)}
                  </span>
                  {isZeroPay && <span className="block text-[10px] text-rose-500 font-normal">₹0 payable</span>}
                </td>
                <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                <td className="px-4 py-3 text-right">
                  <button
                    onClick={() => onViewSlip(r)}
                    title="View Salary Slip"
                    className="px-3 py-1.5 text-xs font-medium rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-900/30 dark:text-blue-400 dark:hover:bg-blue-900/50 transition-colors"
                  >
                    <i className="mgc_file_line mr-1" />View Slip
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

// ─── Sub-tab: Salary Slip ─────────────────────────────────────────────────────

const SalarySlip: React.FC<{ record: VolunteerSalary; onClose: () => void; inline?: boolean }> = ({ record: r, onClose, inline }) => {
  const slipRef = useRef<HTMLDivElement>(null);
  const { user } = useAuthStore();
  const { organization, getOrganization } = useOrganizationStore();

  useEffect(() => {
    if (!organization) {
      getOrganization();
    }
  }, [organization, getOrganization]);

  const orgDisplayName = organization?.name || (user as any)?.organization_name || (user as any)?.org_name || "NGO Management System";
  const orgRegNo = organization?.registration_no ? `Reg. No: ${organization.registration_no}` : "";
  const orgAddress = organization?.address || "";
  const orgEmail = organization?.email || "";
  const orgPhone = organization?.phone || "";

  const grossComponentTotal =
    Number(r.basic_pay || 0) +
    Number(r.hra || 0) +
    Number(r.transport_allowance || 0) +
    Number(r.medical_allowance || 0) +
    Number(r.special_allowance || 0);
  const otherBasePay = Math.max(
    0,
    Number((Number(r.gross_salary || 0) - grossComponentTotal).toFixed(2)),
  );
  const grossEarnings = [
    { label: "Basic Pay", value: r.basic_pay },
    { label: "HRA", value: r.hra },
    { label: "Other Base Pay", value: otherBasePay },
    { label: "Transport Allowance", value: r.transport_allowance },
    { label: "Medical Allowance", value: r.medical_allowance },
    { label: "Special Allowance", value: r.special_allowance },
  ].filter(e => (e.value ?? 0) > 0);
  const totalEarnings = Number(r.gross_salary || 0) + Number(r.overtime_pay || 0);

  useEffect(() => {
    if (!inline) {
      document.body.style.overflow = "hidden";
      return () => { document.body.style.overflow = ""; };
    }
  }, [inline]);

  const handlePrint = () => {
    const content = slipRef.current?.innerHTML;
    if (!content) return;
    const win = window.open("", "_blank");
    if (!win) return;
    win.document.write(`
      <html><head><title>Salary Slip — ${r.user_name}</title>
      <style>
        body { font-family: Arial, sans-serif; padding: 32px; color: #111; }
        table { width: 100%; border-collapse: collapse; }
        td, th { padding: 7px 12px; font-size: 13px; }
        th { background: #f4f4f4; font-weight: 600; text-align: left; }
        .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
        .section { margin-bottom: 20px; }
        .total { font-weight: 700; font-size: 15px; }
        .sep { border-top: 1px solid #e5e5e5; margin: 12px 0; }
        .text-right { text-align: right; }
        .badge { display: inline-block; padding: 3px 10px; border-radius: 20px; font-size: 11px; }
        .green { background: #dcfce7; color: #166534; }
        .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #0ea5e9; margin-bottom: 20px; padding-bottom: 12px; }
        @media print { button { display: none; } }
      </style></head><body>${content}</body></html>
    `);
    win.document.close();
    win.print();
  };

  const content = (
    <div className={`bg-white dark:bg-gray-900 rounded-2xl ${inline ? 'border border-gray-200 dark:border-gray-700 w-full' : 'shadow-2xl w-full max-w-3xl'}`}>
      {/* Toolbar */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700">
        <h5 className="text-base font-bold text-gray-800 dark:text-gray-100">Salary Slip</h5>
        <div className="flex gap-2">
          <button
            onClick={handlePrint}
            className="px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors flex items-center gap-2"
          >
            <i className="mgc_print_line" />Print
          </button>
          {!inline && (
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
            >
              Close
            </button>
          )}
        </div>
      </div>

      {/* Slip body */}
      <div ref={slipRef} className="p-8">
        {/* Header */}
        <div className="flex justify-between items-start mb-6 pb-4 border-b-2 border-sky-500">
          <div>
            <h2 className="text-2xl font-bold text-sky-700 dark:text-sky-400">{orgDisplayName}</h2>
            {orgRegNo && <p className="text-xs text-gray-500 font-medium mt-0.5">{orgRegNo}</p>}
            {(orgAddress || orgEmail || orgPhone) && (
              <p className="text-xs text-gray-400 mt-0.5">
                {[orgAddress, orgEmail, orgPhone].filter(Boolean).join(" · ")}
              </p>
            )}
            <p className="text-sm text-gray-600 dark:text-gray-300 font-semibold mt-1.5">Salary Slip — {monthLabel(r.salary_month)}</p>
          </div>
          <div className="text-right">
            <StatusBadge status={r.status} />
            {r.payment_date && <p className="text-xs text-gray-400 mt-1">Paid: {r.payment_date?.slice(0, 10)}</p>}
          </div>
        </div>

        {r.salary_month === CURRENT_MONTH && (
          <div className="mb-6 bg-amber-50 dark:bg-amber-900/20 border-l-4 border-amber-500 p-4 rounded-r-lg flex items-start gap-3">
            <i className="mgc_warning_line text-amber-500 text-xl flex-shrink-0" />
            <div>
              <h3 className="text-sm font-bold text-amber-800 dark:text-amber-400">Partial Month Projection</h3>
              <p className="text-sm text-amber-700 dark:text-amber-500 mt-1">
                ⚠️ This is a partial-month projection — the month is not yet complete. Figures may change based on attendance.
              </p>
            </div>
          </div>
        )}

        {/* Employee info */}
        <div className="grid grid-cols-2 gap-6 mb-6 bg-gray-50 dark:bg-gray-800 rounded-xl p-4">
          <div>
            <p className="text-xs text-gray-400 uppercase tracking-wide">Employee Name</p>
            <p className="font-semibold text-gray-800 dark:text-gray-100 mt-0.5">{r.user_name}</p>
          </div>
          <div>
            <p className="text-xs text-gray-400 uppercase tracking-wide">Designation</p>
            <p className="font-semibold text-gray-800 dark:text-gray-100 mt-0.5">{r.role_name}</p>
          </div>
          <div>
            <p className="text-xs text-gray-400 uppercase tracking-wide">Employee Type</p>
            <p className="font-semibold text-gray-800 dark:text-gray-100 mt-0.5 capitalize">{r.user_type === "daily_wage" ? "Daily Wage" : r.user_type}</p>
          </div>
          <div>
            <p className="text-xs text-gray-400 uppercase tracking-wide">Payment Mode</p>
            <p className="font-semibold text-gray-800 dark:text-gray-100 mt-0.5">{r.payment_mode || "—"}</p>
          </div>
        </div>

        {/* Attendance summary */}
        <div className="mb-6">
          <h6 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-3">Attendance Summary</h6>
          <div className="grid grid-cols-5 gap-3">
            {[
              { label: "Working Days", value: r.working_days, color: "bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" },
              { label: "Present", value: r.present_days, color: "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" },
              { label: "Absent", value: r.absent_days, color: "bg-rose-50 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400" },
              { label: "Leave", value: r.leave_days, color: "bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" },
              { label: "Late Marks", value: r.late_days, color: "bg-orange-50 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400" },
            ].map(c => (
              <div key={c.label} className={`rounded-xl p-3 text-center ${c.color}`}>
                <p className="text-2xl font-bold">{c.value}</p>
                <p className="text-[11px] mt-0.5 font-medium">{c.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Earnings & Deductions */}
        <div className="grid grid-cols-2 gap-6 mb-6">
          <div>
            <h6 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-3">Earnings</h6>
            <table className="w-full text-sm">
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {grossEarnings.map(e => (
                  <tr key={e.label}>
                    <td className="py-2 text-gray-600 dark:text-gray-400">{e.label}</td>
                    <td className="py-2 text-right font-medium text-gray-800 dark:text-gray-200">{fmt(e.value)}</td>
                  </tr>
                ))}
                <tr className="border-t-2 border-gray-200 dark:border-gray-600">
                  <td className="py-2 font-bold text-gray-800 dark:text-gray-100">Gross Salary</td>
                  <td className="py-2 text-right font-bold text-gray-800 dark:text-gray-100">{fmt(r.gross_salary)}</td>
                </tr>
                {Number(r.overtime_pay || 0) > 0 && (
                  <>
                    <tr>
                      <td className="py-2 text-gray-600 dark:text-gray-400">Overtime Pay</td>
                      <td className="py-2 text-right font-medium text-gray-800 dark:text-gray-200">{fmt(r.overtime_pay)}</td>
                    </tr>
                    <tr className="border-t border-gray-200 dark:border-gray-600">
                      <td className="py-2 font-bold text-gray-800 dark:text-gray-100">Total Earnings</td>
                      <td className="py-2 text-right font-bold text-gray-800 dark:text-gray-100">{fmt(totalEarnings)}</td>
                    </tr>
                  </>
                )}
              </tbody>
            </table>
          </div>

          <div>
            <h6 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-3">Deductions</h6>
            <table className="w-full text-sm">
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {[
                  { label: "Absent Deduction", value: r.absent_deduction },
                  { label: "Late Deduction", value: r.late_deduction },
                  { label: "PF (Employee)", value: r.pf_employee },
                  { label: "ESI (Employee)", value: r.esi_employee },
                  { label: "Professional Tax", value: r.professional_tax },
                ].filter(d => (d.value ?? 0) > 0).map(d => (
                  <tr key={d.label}>
                    <td className="py-2 text-gray-600 dark:text-gray-400">{d.label}</td>
                    <td className="py-2 text-right font-medium text-rose-600 dark:text-rose-400">-{fmt(d.value)}</td>
                  </tr>
                ))}
                <tr className="border-t-2 border-gray-200 dark:border-gray-600">
                  <td className="py-2 font-bold text-gray-800 dark:text-gray-100">Total Deductions</td>
                  <td className="py-2 text-right font-bold text-rose-600 dark:text-rose-400">-{fmt(r.total_deductions)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Net Pay */}
        <div className="bg-gradient-to-r from-emerald-500 to-teal-600 rounded-xl p-5 text-white flex items-center justify-between">
          <div>
            <p className="text-sm opacity-90">Net Take-Home Pay</p>
            <p className="text-3xl font-bold mt-1">{fmt(r.net_pay)}</p>
          </div>
          {Number(r.overtime_hours) > 0 && (
            <div className="text-right">
              <p className="text-sm opacity-90">Overtime</p>
              <p className="text-lg font-bold">{Number(r.overtime_hours).toFixed(2)}h · {fmt(r.overtime_pay)}</p>
            </div>
          )}
        </div>

        {/* Employer contributions */}
        {(r.pf_employer > 0 || r.esi_employer > 0) && (
          <div className="mt-4 bg-sky-50 dark:bg-sky-900/20 rounded-xl p-4">
            <p className="text-xs font-semibold text-sky-700 dark:text-sky-400 uppercase tracking-wide mb-2">Employer Contributions (informational)</p>
            <div className="flex gap-6 text-sm">
              {r.pf_employer > 0 && <span className="text-gray-700 dark:text-gray-300">PF: <strong>{fmt(r.pf_employer)}</strong></span>}
              {r.esi_employer > 0 && <span className="text-gray-700 dark:text-gray-300">ESI: <strong>{fmt(r.esi_employer)}</strong></span>}
              <span className="text-gray-700 dark:text-gray-300">CTC: <strong>{fmt(r.ctc)}</strong></span>
            </div>
          </div>
        )}

        {/* Legal Notes & Authorized Signatory */}
        <div className="mt-8 pt-6 border-t border-gray-200 dark:border-gray-700 grid grid-cols-2 gap-8 text-xs text-gray-500">
          <div>
            <p className="font-semibold text-gray-700 dark:text-gray-300">Statutory & NGO Compliance Note:</p>
            <p className="mt-1">
              This is a verified, system-generated payslip. Deductions are calculated per NGO guidelines and statutory labor standards.
            </p>
          </div>
          <div className="text-right flex flex-col items-end justify-end">
            <div className="w-48 border-b border-gray-400 dark:border-gray-500 mb-1" />
            <p className="font-bold text-gray-800 dark:text-gray-200">Authorized Signatory</p>
            <p className="text-[11px] text-gray-400">Finance & Administration Dept.</p>
          </div>
        </div>
      </div>
    </div>
  );

  if (inline) return content;
  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 overflow-y-auto"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="min-h-full flex items-start justify-center p-4 py-8">
        {content}
      </div>
    </div>
  );
};

// ─── Sub-tab: Disburse Confirmation Modal ─────────────────────────────────────

const DisburseModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  selectedRecords: VolunteerSalary[];
  ngoFundBalance: number | null;
  paymentMode: string;
  setPaymentMode: (m: string) => void;
  paymentDate: string;
  setPaymentDate: (d: string) => void;
  processing: boolean;
  salaryAssignments: any[];
  salaryAssignableUsers: any[];
}> = ({
  isOpen,
  onClose,
  onConfirm,
  selectedRecords,
  ngoFundBalance,
  paymentMode,
  setPaymentMode,
  paymentDate,
  setPaymentDate,
  processing,
  salaryAssignments,
  salaryAssignableUsers,
}) => {
  if (!isOpen) return null;

  const totalPayout = selectedRecords.reduce((sum, r) => sum + (r.net_pay || 0), 0);
  const staffRecords = selectedRecords.filter((r) => r.user_type === "staff");
  const volunteerRecords = selectedRecords.filter((r) => r.user_type === "volunteer");
  const dailyWageRecords = selectedRecords.filter((r) => r.user_type === "daily_wage");
  const isInsufficient = ngoFundBalance !== null && ngoFundBalance < totalPayout;

  const isBankMode = ["Bank Transfer", "NEFT", "RTGS"].includes(paymentMode);
  const isUpiMode = paymentMode === "UPI";

  const missingDetails = selectedRecords.filter((r) => {
    const assignment = salaryAssignments.find((a) => Number(a.user_id) === Number(r.user_id));
    const userOption = salaryAssignableUsers.find((u) => Number(u.user_id) === Number(r.user_id));
    if (isBankMode) {
      const bankAcc = assignment?.bank_account_number || (userOption as any)?.bank_account_number;
      const ifsc = assignment?.ifsc_code || (userOption as any)?.ifsc_code;
      return !bankAcc || !ifsc;
    }
    if (isUpiMode) {
      const upi = assignment?.upi_id || (userOption as any)?.upi_id;
      return !upi;
    }
    return false;
  });

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden border border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 flex items-center justify-center font-bold">
              <i className="mgc_send_line text-xl" />
            </div>
            <div>
              <h4 className="text-base font-bold text-gray-900 dark:text-gray-100">Confirm Salary Disbursement</h4>
              <p className="text-xs text-gray-500">Review payout summary and authorize disbursements</p>
            </div>
          </div>
          <button onClick={onClose} disabled={processing} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
            <i className="mgc_close_line text-xl" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Summary Cards */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800/50 rounded-xl p-3.5 text-center">
              <p className="text-xs text-emerald-700 dark:text-emerald-400 uppercase font-semibold">Total Payout</p>
              <p className="text-xl font-extrabold text-emerald-700 dark:text-emerald-300 mt-1">{fmt(totalPayout)}</p>
            </div>
            <div className="bg-sky-50 dark:bg-sky-900/20 border border-sky-200 dark:border-sky-800/50 rounded-xl p-3.5 text-center">
              <p className="text-xs text-sky-700 dark:text-sky-400 uppercase font-semibold">Recipients</p>
              <p className="text-xl font-extrabold text-sky-700 dark:text-sky-300 mt-1">{selectedRecords.length} Members</p>
            </div>
            <div className={`border rounded-xl p-3.5 text-center ${
              isInsufficient ? "bg-rose-50 border-rose-200 text-rose-700 dark:bg-rose-900/20" : "bg-purple-50 border-purple-200 text-purple-700 dark:bg-purple-900/20"
            }`}>
              <p className="text-xs uppercase font-semibold">NGO Fund Balance</p>
              <p className="text-xl font-extrabold mt-1">{ngoFundBalance !== null ? fmt(ngoFundBalance) : "—"}</p>
            </div>
          </div>

          {/* Breakdown Badges */}
          <div className="flex flex-wrap gap-2 text-xs">
            {staffRecords.length > 0 && (
              <span className="px-3 py-1 rounded-lg bg-blue-100 dark:bg-blue-900/40 text-blue-800 dark:text-blue-300 font-medium">
                Fixed Staff: {staffRecords.length} ({fmt(staffRecords.reduce((s, r) => s + (r.net_pay || 0), 0))})
              </span>
            )}
            {volunteerRecords.length > 0 && (
              <span className="px-3 py-1 rounded-lg bg-purple-100 dark:bg-purple-900/40 text-purple-800 dark:text-purple-300 font-medium">
                Volunteers: {volunteerRecords.length} ({fmt(volunteerRecords.reduce((s, r) => s + (r.net_pay || 0), 0))})
              </span>
            )}
            {dailyWageRecords.length > 0 && (
              <span className="px-3 py-1 rounded-lg bg-orange-100 dark:bg-orange-900/40 text-orange-800 dark:text-orange-300 font-medium">
                Daily Wage: {dailyWageRecords.length} ({fmt(dailyWageRecords.reduce((s, r) => s + (r.net_pay || 0), 0))})
              </span>
            )}
          </div>

          {/* Warnings */}
          {isInsufficient && (
            <div className="bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800 p-3.5 rounded-xl text-xs text-rose-800 dark:text-rose-300 flex items-start gap-2.5">
              <i className="mgc_warning_line text-base text-rose-600 flex-shrink-0 mt-0.5" />
              <div>
                <strong>Insufficient NGO Funds!</strong> Payout amount of {fmt(totalPayout)} exceeds available balance of {fmt(ngoFundBalance)}. Please reduce selection or top up organization funds.
              </div>
            </div>
          )}

          {missingDetails.length > 0 && (
            <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 p-3.5 rounded-xl text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2.5">
              <i className="mgc_warning_line text-base text-amber-600 flex-shrink-0 mt-0.5" />
              <div>
                <strong>Missing Payment Details:</strong> The following member(s) do not have {isBankMode ? "Bank Account / IFSC" : "UPI ID"} configured:
                <p className="mt-1 font-semibold">{missingDetails.map((m) => m.user_name).join(", ")}</p>
                <p className="mt-1 text-[11px] text-amber-700 dark:text-amber-400">Please update their Salary Assignment or switch payment mode to Cash/Cheque.</p>
              </div>
            </div>
          )}

          {/* Controls */}
          <div className="grid grid-cols-2 gap-4 pt-2">
            <div>
              <label className="text-xs font-semibold text-gray-700 dark:text-gray-300 block mb-1">Payment Mode *</label>
              <select
                value={paymentMode}
                onChange={(e) => setPaymentMode(e.target.value)}
                className="form-select w-full text-sm"
              >
                {["Bank Transfer", "Cash", "Cheque", "UPI", "NEFT", "RTGS"].map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-700 dark:text-gray-300 block mb-1">Disbursement Date *</label>
              <input
                type="date"
                value={paymentDate}
                max={new Date().toISOString().slice(0, 10)}
                onChange={(e) => setPaymentDate(e.target.value)}
                className="form-input w-full text-sm"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/50">
          <button
            onClick={onClose}
            disabled={processing}
            className="px-4 py-2 text-sm font-medium rounded-lg border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={processing || isInsufficient || (missingDetails.length > 0 && (isBankMode || isUpiMode))}
            className="px-5 py-2 text-sm font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2 shadow-sm"
          >
            {processing ? <i className="mgc_loading_4_line animate-spin" /> : <i className="mgc_check_line" />}
            Authorize & Disburse ({selectedRecords.length})
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── Sub-tab: Salary Settings ────────────────────────────────────────────────

const SettingsSection: React.FC<{
  settings: VolunteerSalarySettings;
  onSave: (s: VolunteerSalarySettings) => Promise<void>;
  loading: boolean;
}> = ({ settings, onSave, loading }) => {
  const [form, setForm] = useState<VolunteerSalarySettings>(settings);
  useEffect(() => { setForm(settings); }, [settings]);

  const handleNum = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm(prev => ({ ...prev, [e.target.name]: parseFloat(e.target.value) || 0 }));
  };
  const handleBool = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.checked }));
  };
  const handleStr = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const Field: React.FC<{ label: string; name: string; type?: string; unit?: string; children?: React.ReactNode }> = ({ label, name, type = "number", unit }) => (
    <div className="flex flex-col gap-1">
      <label className="text-xs font-medium text-gray-600 dark:text-gray-400">{label}</label>
      <div className="relative">
        <input
          type={type}
          name={name}
          value={(form as any)[name]}
          onChange={handleNum}
          className="form-input w-full text-sm pr-8 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
          step="0.01"
          min="0"
        />
        {unit && <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-gray-400">{unit}</span>}
      </div>
    </div>
  );

  const SelectField: React.FC<{ label: string; name: string; options: { value: string; label: string }[] }> = ({ label, name, options }) => (
    <div className="flex flex-col gap-1">
      <label className="text-xs font-medium text-gray-600 dark:text-gray-400">{label}</label>
      <select
        name={name}
        value={(form as any)[name] ?? ""}
        onChange={handleStr}
        className="form-select w-full text-sm"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
    </div>
  );

  const BoolField: React.FC<{ label: string; name: string }> = ({ label, name }) => (
    <label className="flex items-center gap-3 cursor-pointer">
      <div className="relative">
        <input type="checkbox" name={name} checked={(form as any)[name]} onChange={handleBool} className="sr-only" />
        <div className={`w-10 h-5 rounded-full transition-colors ${(form as any)[name] ? "bg-blue-600" : "bg-gray-300 dark:bg-gray-600"}`} />
        <div className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${(form as any)[name] ? "translate-x-5" : ""}`} />
      </div>
      <span className="text-sm text-gray-700 dark:text-gray-300">{label}</span>
    </label>
  );

  const SectionCard: React.FC<{ title: string; icon: string; color: string; children: React.ReactNode }> = ({ title, icon, color, children }) => (
    <div className={`card border-t-4 ${color}`}>
      <div className="px-5 py-4 border-b border-gray-200 dark:border-gray-700 flex items-center gap-2">
        <i className={`${icon} text-lg`} />
        <h5 className="text-sm font-bold text-gray-800 dark:text-gray-100">{title}</h5>
      </div>
      <div className="p-5 grid grid-cols-2 md:grid-cols-3 gap-4">{children}</div>
    </div>
  );

  return (
    <div className="space-y-4">
      <SectionCard title="Fixed Staff Salary Structure" icon="mgc_user_star_line" color="border-blue-500">
        <Field label="Basic Pay %" name="basic_pct" unit="%" />
        <Field label="HRA %" name="hra_pct" unit="%" />
        <Field label="Overtime Rate (per hr)" name="overtime_rate" unit="₹" />
      </SectionCard>

      <SectionCard title="Deduction Settings" icon="mgc_minus_circle_line" color="border-rose-500">
        <Field label="Late Deduction (per day, ₹)" name="late_deduction_fixed" unit="₹" />
        <Field label="Late Allowed Days" name="late_allowed_days" />
      </SectionCard>

      <SectionCard title="PF / ESI / Statutory" icon="mgc_shield_line" color="border-purple-500">
        <Field label="PF Employee %" name="pf_employee_pct" unit="%" />
        <Field label="PF Employer %" name="pf_employer_pct" unit="%" />
        <Field label="Professional Tax" name="professional_tax" unit="₹" />
        <div className="col-span-full flex flex-wrap gap-4 pt-2">
          <BoolField label="Apply PF on Basic only" name="apply_pf_on_basic" />
          <BoolField label="Exclude Volunteers from PF/ESI" name="exclude_volunteers_pf_esi" />
        </div>
      </SectionCard>

      <div className="flex justify-end pt-2">
        <button
          disabled={loading}
          onClick={() => onSave(form)}
          className="px-6 py-2.5 text-sm font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60 transition-colors flex items-center gap-2"
        >
          {loading ? <i className="mgc_loading_4_line animate-spin" /> : <i className="mgc_save_line" />}
          Save Settings
        </button>
      </div>
    </div>
  );
};

// ─── Main SalaryTab Component ─────────────────────────────────────────────────

type SalarySubTab = "payroll" | "paid" | "process" | "slip" | "history" | "overtime" | "assignments" | "settings";

const VolunteerSalaryApp: React.FC = () => {
  const { user } = useAuthStore();
  const { roles, fetchRoles } = useRoleStore();

  useEffect(() => {
    fetchRoles();
  }, [fetchRoles]);

  const isAdmin = useMemo(() => {
    if (!user?.role_id) return false;
    if (Number(user.role_id) === 1) return true;
    const userRole = roles.find((role) => Number(role.id) === Number(user.role_id));
    return userRole?.name?.toLowerCase().includes("admin") ?? false;
  }, [roles, user?.role_id]);
  const {
    loading,
    salarySettings,
    monthlyPayroll,
    salaryHistory,
    overtimeRecords,
    salaryAssignableUsers,
    fetchSalarySettings,
    saveSalarySettings,
    fetchMonthlyPayroll,
    calculateMonthlySalary,
    processSalaries,
    fetchSalaryHistory,
    fetchOvertime,
    ngoFundBalance,
    fetchNgoFundBalance,
    fetchSalaryAssignableUsers,
  } = useVolunteerAttendanceStore();

  const [subTab, setSubTab] = useState<SalarySubTab>("payroll");
  const [selectedMonth, setSelectedMonth] = useState(CURRENT_MONTH);
  const [typeFilter, setTypeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [viewSlip, setViewSlip] = useState<VolunteerSalary | null>(null);
  const [paymentMode, setPaymentMode] = useState("Bank Transfer");
  const [historySearch, setHistorySearch] = useState("");
  const [otFilter, setOtFilter] = useState<"" | "pending" | "approved" | "rejected">("");
  const [calculating, setCalculating] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [slipUserId, setSlipUserId] = useState<number | "">("");
  const [showDisburseModal, setShowDisburseModal] = useState(false);
  const [disburseDate, setDisburseDate] = useState(new Date().toISOString().slice(0, 10));

  // Fetch on mount and month change
  useEffect(() => {
    fetchSalarySettings();
    fetchSalaryAssignableUsers();
  }, []);

  useEffect(() => {
    fetchMonthlyPayroll({ month: selectedMonth });
  }, [selectedMonth]);

  const filteredMonthlyPayroll = useMemo(() => {
    return monthlyPayroll.filter(r => {
      if (typeFilter && r.user_type !== typeFilter) return false;
      if (statusFilter && r.status !== statusFilter) return false;
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        if (
          !r.user_name?.toLowerCase().includes(query) &&
          !r.user_email?.toLowerCase().includes(query)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [monthlyPayroll, typeFilter, statusFilter, searchQuery]);

  const memberOptions = useMemo(() => {
    const map = new Map<number, { user_id: number; user_name: string; role_name: string }>();

    salaryAssignableUsers.forEach((u: any) => {
      map.set(Number(u.id), {
        user_id: Number(u.id),
        user_name: u.name,
        role_name: u.role_name || "Member",
      });
    });

    monthlyPayroll.forEach((r: any) => {
      const uId = Number(r.user_id);
      if (!map.has(uId)) {
        map.set(uId, {
          user_id: uId,
          user_name: r.user_name,
          role_name: r.role_name || "Member",
        });
      }
    });

    return Array.from(map.values()).sort((a, b) => a.user_name.localeCompare(b.user_name));
  }, [salaryAssignableUsers, monthlyPayroll]);

  useEffect(() => {
    if (subTab === "history") fetchSalaryHistory(historySearch);
    if (subTab === "overtime") fetchOvertime();
    if (subTab === "process") fetchNgoFundBalance();
  }, [subTab, historySearch]);

  // KPI computations
  const kpi = {
    totalPayroll: filteredMonthlyPayroll.reduce((s, r) => s + (r.gross_salary ?? 0), 0),
    totalPaid: filteredMonthlyPayroll.filter(r => r.status === "paid").reduce((s, r) => s + (r.net_pay ?? 0), 0),
    totalPending: filteredMonthlyPayroll.filter(r => r.status === "pending").length,
    totalDeductions: filteredMonthlyPayroll.reduce((s, r) => s + (r.total_deductions ?? 0), 0),
    netDisbursed: filteredMonthlyPayroll.filter(r => r.status === "paid").reduce((s, r) => s + (r.net_pay ?? 0), 0),
  };

  // KPI specifically for volunteers (subset of payroll rows)
  const volunteerKPI = useMemo(() => {
    const rows = filteredMonthlyPayroll.filter(r => r.user_type === "volunteer");
    const totalPayroll = rows.reduce((s, r) => s + (r.gross_salary ?? 0), 0);
    const totalPaid = rows.filter(r => r.status === "paid").reduce((s, r) => s + (r.net_pay ?? 0), 0);
    const totalPending = rows.filter(r => r.status === "pending").length;
    const totalDeductions = rows.reduce((s, r) => s + (r.total_deductions ?? 0), 0);
    const netDisbursed = rows.filter(r => r.status === "paid").reduce((s, r) => s + (r.net_pay ?? 0), 0);
    return {
      totalPayroll,
      totalPaid,
      totalPending,
      totalDeductions,
      netDisbursed,
      totalRecords: rows.length,
    };
  }, [filteredMonthlyPayroll]);

  const selectedRecordsForDisburse = useMemo(() => {
    return filteredMonthlyPayroll.filter(
      r => selectedIds.has(Number(r.user_id)) && r.status === "pending" && Number(r.net_pay || 0) > 0
    );
  }, [filteredMonthlyPayroll, selectedIds]);

  const handleCalculate = async () => {
    if (selectedMonth > CURRENT_MONTH) {
      showErrorAlert("Invalid Month", "Cannot calculate salary for future months.");
      return;
    }
    setCalculating(true);
    try {
      const res = await calculateMonthlySalary(selectedMonth);
      if (res?.data?.skipped > 0) {
        showInfoAlert("Partially Calculated", `${res.data.skipped} record(s) already paid and were not recalculated.`);
      } else {
        showSuccessAlert("Success!", "Salaries calculated successfully.");
      }
    } catch (err: any) {
      showErrorAlert("Calculation Failed", err.response?.data?.message || err.message || "Failed to calculate salaries.");
    } finally {
      setCalculating(false);
    }
  };

  const handleOpenDisburseModal = () => {
    if (selectedIds.size === 0) {
      showErrorAlert("Selection Required", "Please select at least one pending member to disburse.");
      return;
    }
    if (selectedMonth > CURRENT_MONTH) {
      showErrorAlert("Invalid Month", "Cannot disburse salary for future months.");
      return;
    }
    if (selectedRecordsForDisburse.length === 0) {
      showErrorAlert("Invalid Selection", "Selected members have ₹0 payable salary or are already paid.");
      return;
    }
    setShowDisburseModal(true);
  };

  const handleProcess = async () => {
    if (selectedRecordsForDisburse.length === 0) return;
    
    const validUserIds = selectedRecordsForDisburse.map(r => Number(r.user_id));
    const totalNetPay = selectedRecordsForDisburse.reduce((sum, r) => sum + (r.net_pay ?? 0), 0);
        
    if (ngoFundBalance !== null && ngoFundBalance < totalNetPay) {
      showErrorAlert(
        "Insufficient Funds",
        `NGO balance is ₹${ngoFundBalance.toLocaleString('en-IN', { maximumFractionDigits: 2 })} but selected payout is ₹${totalNetPay.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
      );
      return;
    }
    
    setProcessing(true);
    try {
      await processSalaries({
        month: selectedMonth,
        user_ids: validUserIds,
        payment_mode: paymentMode,
        payment_date: disburseDate || new Date().toISOString().slice(0, 10),
      });
      setSelectedIds(new Set());
      setShowDisburseModal(false);
      showSuccessAlert("Success!", `${validUserIds.length} salary records disbursed successfully.`);
      fetchNgoFundBalance();
      fetchMonthlyPayroll({ month: selectedMonth });
    } catch (err: any) {
      showErrorAlert("Disbursement Failed", err.response?.data?.message || err.message || "Failed to process salaries.");
    } finally {
      setProcessing(false);
    }
  };

  const toggleId = useCallback((id: number) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      const numId = Number(id);
      next.has(numId) ? next.delete(numId) : next.add(numId);
      return next;
    });
  }, []);

  const toggleAll = useCallback((ids: number[]) => {
    setSelectedIds(prev => {
      const numIds = ids.map(Number);
      const allSelected = numIds.every(id => prev.has(id));
      if (allSelected) return new Set();
      return new Set([...prev, ...numIds]);
    });
  }, []);

  useEffect(() => {
    if (!isAdmin) {
      setSubTab("slip");
      if (user?.id) {
        setSlipUserId(Number(user.id));
      }
    }
  }, [isAdmin, user?.id]);

  const filteredOt: OvertimeRecord[] = overtimeRecords.filter(r =>
    !otFilter || r.status === otFilter
  );

  const mySalaryRecord = useMemo(() => {
    if (!user?.id) return null;
    return monthlyPayroll.find(r => Number(r.user_id) === Number(user.id)) || null;
  }, [monthlyPayroll, user?.id]);

  const subTabs: { id: SalarySubTab; label: string; icon: string }[] = useMemo(() => {
    if (!isAdmin) {
      return [
        { id: "slip" as SalarySubTab, label: "My Salary Slip", icon: "mgc_file_invoice_line" },
        { id: "history" as SalarySubTab, label: "My Payment History", icon: "mgc_history_line" },
        { id: "overtime" as SalarySubTab, label: "My Overtime", icon: "mgc_hourglass_line" },
      ];
    }
    return [
      { id: "payroll", label: "Monthly Payroll", icon: "mgc_wallet_line" },
      { id: "paid", label: "Paid Salaries", icon: "mgc_check_circle_line" },
      { id: "process", label: "Bulk Processing", icon: "mgc_send_line" },
      { id: "slip", label: "Salary Slip", icon: "mgc_file_invoice_line" },
      { id: "history", label: "Payment History", icon: "mgc_history_line" },
      { id: "overtime", label: "Overtime Records", icon: "mgc_hourglass_line" },
      { id: "assignments" as SalarySubTab, label: "Salary Assignments", icon: "mgc_user_add_line" },
      { id: "settings" as SalarySubTab, label: "Salary Settings", icon: "mgc_settings_4_line" },
    ];
  }, [isAdmin]);

  return (
    <>
      <PageBreadcrumb name="Salary Management" title="Salary Management" breadCrumbItems={["Apps", "Salary Management"]} />
      <div className="space-y-5">
        {/* ── KPI Cards ── */}
        {isAdmin ? (
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
            <KpiCard label="Total Payroll" value={fmt(kpi.totalPayroll)} icon={<Wallet className="text-2xl text-sky-600" />} color="border-blue-500" />
            <KpiCard label="Salaries Paid" value={fmt(kpi.totalPaid)} icon={<CheckCircle className="text-2xl text-emerald-600" />} color="border-emerald-500" />
            <KpiCard label="Pending" value={`${kpi.totalPending} members`} icon={<Clock className="text-2xl text-amber-600" />} color="border-amber-500" />
            <KpiCard label="Total Deductions" value={fmt(kpi.totalDeductions)} icon={<MinusCircle className="text-2xl text-rose-600" />} color="border-rose-500" />
            <KpiCard label="Net Disbursed" value={fmt(kpi.netDisbursed)} icon={<Banknote className="text-2xl text-purple-600" />} color="border-purple-500" />
            <KpiCard label="Volunteer Payroll" value={`${fmt(volunteerKPI.totalPayroll)} (${volunteerKPI.totalRecords})`} icon={<Users className="text-2xl text-indigo-600" />} color="border-indigo-500" />
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
            <KpiCard label="My Net Salary" value={fmt(mySalaryRecord?.net_pay)} icon={<Wallet className="text-2xl text-emerald-600" />} color="border-emerald-500" />
            <KpiCard label="Gross Pay" value={fmt(mySalaryRecord?.gross_salary)} icon={<Banknote className="text-2xl text-blue-600" />} color="border-blue-500" />
            <KpiCard label="Days Present" value={`${mySalaryRecord?.present_days ?? 0}/${mySalaryRecord?.working_days ?? 0} days`} icon={<CheckCircle className="text-2xl text-sky-600" />} color="border-sky-500" />
            <KpiCard label="Overtime" value={`+${Number(mySalaryRecord?.overtime_hours ?? 0).toFixed(2)}h`} icon={<Clock className="text-2xl text-amber-600" />} color="border-amber-500" />
            <KpiCard label="Total Deductions" value={`-${fmt(mySalaryRecord?.total_deductions)}`} icon={<MinusCircle className="text-2xl text-rose-600" />} color="border-rose-500" />
          </div>
        )}

        {/* ── Sub-tab bar ── */}
        <div className="card">
          <div className="flex flex-wrap border-b border-gray-200 dark:border-gray-700">
            {subTabs.map(t => (
              <button
                key={t.id}
                onClick={() => setSubTab(t.id)}
                className={`flex items-center gap-2 px-5 py-3 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${subTab === t.id
                  ? "border-blue-600 text-blue-600 dark:text-blue-400"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                  }`}
              >
                <i className={`${t.icon} text-base`} />
                {t.label}
              </button>
            ))}
          </div>

          {/* ════════════════ PAYROLL SUB-TAB ════════════════ */}
          {subTab === "payroll" && (
            <div className="p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <input
                  type="month"
                  className="form-input text-sm w-full"
                  value={selectedMonth}
                  onChange={e => setSelectedMonth(e.target.value)}
                />
                <select className="form-select text-sm w-full" value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
                  <option value="">All Types</option>
                  <option value="staff">Staff</option>
                  <option value="daily_wage">Daily Wage</option>
                  <option value="volunteer">Volunteer</option>
                </select>
                <select className="form-select text-sm w-full" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
                  <option value="">All Status</option>
                  <option value="pending">Pending</option>
                  <option value="paid">Paid</option>
                  <option value="hold">Hold</option>
                </select>
                <div className="w-full relative group">
                  <button
                    onClick={handleCalculate}
                    disabled={calculating || loading}
                    className="px-4 py-2 text-sm font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60 transition-colors flex items-center justify-center gap-2 w-full h-[38px]"
                  >
                    {calculating ? <i className="mgc_loading_4_line animate-spin" /> : <i className="mgc_refresh_1_line" />}
                    Calculate Salaries
                  </button>
                  {selectedMonth === CURRENT_MONTH && (
                    <div className="absolute top-full mt-2 w-max max-w-xs p-2 bg-gray-800 text-white text-xs rounded shadow-lg invisible opacity-0 group-hover:visible group-hover:opacity-100 transition-all z-50">
                      Current month is ongoing — this will generate a partial projection based on attendance so far.
                    </div>
                  )}
                </div>
              </div>

              <PayrollTable
                rows={filteredMonthlyPayroll}
                onViewSlip={setViewSlip}
                selected={selectedIds}
                onToggle={toggleId}
                onToggleAll={toggleAll}
                isAdmin={isAdmin}
              />
            </div>
          )}

          {/* ════════════════ PAID SALARIES SUB-TAB ════════════════ */}
          {subTab === "paid" && (
            <div className="p-5 space-y-4">
              <div className="flex flex-col sm:flex-row gap-4 justify-between items-start mb-4">
                <div className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-xl p-4 text-sm text-emerald-800 dark:text-emerald-300 flex items-start gap-3 flex-1">
                  <i className="mgc_information_line text-base mt-0.5 flex-shrink-0" />
                  <span>These salaries have already been disbursed for the selected month. They are excluded from calculations and bulk processing.</span>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
                <input
                  type="month"
                  className="form-input text-sm w-full"
                  value={selectedMonth}
                  onChange={e => setSelectedMonth(e.target.value)}
                />
                <select className="form-select text-sm w-full" value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
                  <option value="">All Types</option>
                  <option value="staff">Staff</option>
                  <option value="daily_wage">Daily Wage</option>
                  <option value="volunteer">Volunteer</option>
                </select>
                <div className="lg:col-span-2 relative">
                  <input
                    type="text"
                    className="form-input text-sm w-full pl-9"
                    placeholder="Search by name or email..."
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                  />
                  <i className="mgc_search_line absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                </div>
              </div>

              <PayrollTable
                rows={filteredMonthlyPayroll.filter(r => r.status === "paid")}
                onViewSlip={setViewSlip}
                selected={new Set()}
                onToggle={() => {}}
                onToggleAll={() => {}}
                isAdmin={false}
              />
            </div>
          )}

          {/* ════════════════ BULK PROCESSING SUB-TAB ════════════════ */}
          {subTab === "process" && (
            <div className="p-5 space-y-5">
              <div className="flex flex-col sm:flex-row gap-4 justify-between items-start">
                <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-4 text-sm text-amber-800 dark:text-amber-300 flex items-start gap-3 flex-1">
                  <i className="mgc_information_line text-base mt-0.5 flex-shrink-0" />
                  <span>Select pending salary records below and click <strong>Disburse Selected</strong> to mark them as paid. Only pending salaries can be processed.</span>
                </div>
                <div className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-xl p-4 text-sm flex items-center gap-4 flex-shrink-0 min-w-[250px]">
                  <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-800/50 flex items-center justify-center">
                    <Banknote className="text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <div>
                    <p className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold uppercase tracking-wide">NGO Fund Balance</p>
                    <p className="text-lg font-bold text-emerald-800 dark:text-emerald-300">
                      {ngoFundBalance !== null ? `₹${ngoFundBalance.toLocaleString('en-IN', { maximumFractionDigits: 2 })}` : 'Loading...'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <input
                  type="month"
                  className="form-input text-sm w-full"
                  value={selectedMonth}
                  onChange={e => setSelectedMonth(e.target.value)}
                />
                <select
                  className="form-select text-sm w-full"
                  value={paymentMode}
                  onChange={e => setPaymentMode(e.target.value)}
                >
                  {["Bank Transfer", "Cash", "Cheque", "UPI", "NEFT", "RTGS"].map(m => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
                <button
                  onClick={handleOpenDisburseModal}
                  disabled={selectedIds.size === 0 || processing}
                  className="px-5 py-2 text-sm font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50 transition-colors flex items-center justify-center gap-2 w-full"
                >
                  {processing ? <i className="mgc_loading_4_line animate-spin" /> : <i className="mgc_send_line" />}
                  Disburse {selectedIds.size > 0 ? `(${selectedIds.size})` : ""} Selected
                </button>
              </div>

              <PayrollTable
                rows={filteredMonthlyPayroll.filter(r => r.status === "pending")}
                onViewSlip={setViewSlip}
                selected={selectedIds}
                onToggle={toggleId}
                onToggleAll={toggleAll}
                isAdmin={isAdmin}
              />
            </div>
          )}

          {/* ════════════════ SALARY SLIP SUB-TAB ════════════════ */}
          {subTab === "slip" && (
            <div className="p-5 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  {isAdmin ? (
                    <select
                      className="form-select text-sm w-auto min-w-[250px]"
                      value={slipUserId}
                      onChange={e => setSlipUserId(e.target.value === "" ? "" : Number(e.target.value))}
                    >
                      <option value="">Select Member...</option>
                      {memberOptions.length === 0 ? (
                        <option disabled value="">No members found</option>
                      ) : (
                        memberOptions.map(r => (
                          <option key={r.user_id} value={r.user_id}>{r.user_name} — {r.role_name}</option>
                        ))
                      )}
                    </select>
                  ) : (
                    <div className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                      Salary Slip for: <span className="text-blue-600 dark:text-blue-400 font-bold">{user?.name || "My Account"}</span>
                    </div>
                  )}
                  <input
                    type="month"
                    className="form-input text-sm w-auto"
                    value={selectedMonth}
                    onChange={e => setSelectedMonth(e.target.value)}
                  />
                  {isAdmin && (
                    <button
                      onClick={handleCalculate}
                      disabled={calculating || loading}
                      className="px-4 py-2 text-sm font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60 transition-colors flex items-center gap-2"
                    >
                      {calculating ? <i className="mgc_loading_4_line animate-spin" /> : <i className="mgc_refresh_1_line" />}
                      Calculate / Refresh
                    </button>
                  )}
                </div>
              </div>

              {(isAdmin ? slipUserId : user?.id) ? (
                (() => {
                  const targetId = isAdmin ? Number(slipUserId) : Number(user?.id);
                  const record = monthlyPayroll.find(r => Number(r.user_id) === targetId);
                  return record ? (
                    <div className="max-w-3xl mx-auto">
                      <SalarySlip
                        record={record}
                        onClose={() => { }}
                        inline
                      />
                    </div>
                  ) : (
                    <div className="py-16 text-center text-gray-400">
                      <i className="mgc_file_invoice_line text-5xl block mb-3 opacity-30" />
                      {isAdmin
                        ? "Selected member does not have payroll data calculated for this month."
                        : "No salary slip has been generated for you for this month yet."}
                    </div>
                  );
                })()
              ) : (
                <div className="py-16 text-center text-gray-400">
                  <i className="mgc_file_invoice_line text-5xl block mb-3 opacity-30" />
                  Select a member and month to view their salary slip.
                </div>
              )}
            </div>
          )}

          {/* ════════════════ HISTORY SUB-TAB ════════════════ */}
          {subTab === "history" && (
            <div className="p-5 space-y-4">
              <div className="flex items-center gap-3">
                <div className="relative flex-1 max-w-xs">
                  <i className="mgc_search_line absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    className="form-input pl-9 text-sm"
                    placeholder="Search by name..."
                    value={historySearch}
                    onChange={e => setHistorySearch(e.target.value)}
                  />
                </div>
              </div>

              <div className="relative overflow-x-auto rounded-lg">
                <table className="w-full text-sm divide-y divide-gray-200 dark:divide-gray-700">
                  <thead className="bg-gray-50 dark:bg-gray-800 text-xs uppercase tracking-wider text-gray-600 dark:text-gray-300">
                    <tr>
                      {["#", "Member", "Month", "Type", "Gross", "Net Pay", "Mode", "Paid On", "Status"].map(h => (
                        <th key={h} className="px-4 py-3 text-left whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-700 bg-white dark:bg-gray-900">
                    {salaryHistory.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="py-16 text-center text-gray-400 dark:text-gray-500">
                          <i className="mgc_history_line text-5xl block mb-3 opacity-30" />
                          No payment history found.
                        </td>
                      </tr>
                    ) : salaryHistory.map((r, i) => (
                      <tr key={`${r.user_id}-${r.salary_month}`} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                        <td className="px-4 py-3 text-gray-500">{i + 1}</td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-gray-800 dark:text-gray-200 text-sm">{r.user_name}</div>
                          <div className="text-xs text-gray-400">{r.role_name}</div>
                        </td>
                        <td className="px-4 py-3 text-gray-600 dark:text-gray-400 font-medium">{monthLabel(r.salary_month)}</td>
                        <td className="px-4 py-3 capitalize text-gray-600 dark:text-gray-400">{r.user_type === "daily_wage" ? "Daily Wage" : r.user_type}</td>
                        <td className="px-4 py-3 font-medium text-gray-800 dark:text-gray-200">{fmt(r.gross_salary)}</td>
                        <td className="px-4 py-3 font-bold text-emerald-700 dark:text-emerald-400">{fmt(r.net_pay)}</td>
                        <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{r.payment_mode || "—"}</td>
                        <td className="px-4 py-3 text-gray-600 dark:text-gray-400 text-xs">{r.payment_date?.slice(0, 10) || "—"}</td>
                        <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ════════════════ OVERTIME RECORDS SUB-TAB ════════════════ */}
          {subTab === "overtime" && (
            <div className="p-5 space-y-4">
              <div className="flex items-center gap-3">
                <select className="form-select text-sm w-auto" value={otFilter} onChange={e => setOtFilter(e.target.value as any)}>
                  <option value="">All Status</option>
                  <option value="pending">Pending</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                </select>
                <span className="ml-auto text-xs text-gray-400">{filteredOt.length} records</span>
              </div>

              <div className="relative overflow-x-auto rounded-lg">
                <table className="w-full text-sm divide-y divide-gray-200 dark:divide-gray-700">
                  <thead className="bg-gray-50 dark:bg-gray-800 text-xs uppercase tracking-wider text-gray-600 dark:text-gray-300">
                    <tr>
                      {["#", "Member", "Date", "In Time", "Out Time", "Expected Out", "OT Hours", "Status", "Note"].map(h => (
                        <th key={h} className="px-4 py-3 text-left whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-700 bg-white dark:bg-gray-900">
                    {filteredOt.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="py-16 text-center text-gray-400 dark:text-gray-500">
                          <i className="mgc_hourglass_line text-5xl block mb-3 opacity-30" />
                          No overtime records found.
                        </td>
                      </tr>
                    ) : filteredOt.map((ot, i) => (
                      <tr key={ot.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                        <td className="px-4 py-3 text-gray-500">{i + 1}</td>
                        <td className="px-4 py-3 font-medium text-gray-800 dark:text-gray-200 whitespace-nowrap">
                          {(ot as any).user_name || `ID: ${ot.user_id}`}
                        </td>
                        <td className="px-4 py-3 text-gray-600 dark:text-gray-400 font-mono text-xs">
                          {ot.ot_date}
                        </td>
                        <td className="px-4 py-3 text-gray-600 dark:text-gray-400 font-mono text-xs">{ot.in_time}</td>
                        <td className="px-4 py-3 text-gray-600 dark:text-gray-400 font-mono text-xs">{ot.out_time}</td>
                        <td className="px-4 py-3 text-gray-600 dark:text-gray-400 font-mono text-xs">{ot.expected_out_time}</td>
                        <td className="px-4 py-3">
                          <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-orange-50 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400">
                            +{Number(ot.ot_hours).toFixed(2)}h
                          </span>
                        </td>
                        <td className="px-4 py-3"><StatusBadge status={ot.status} /></td>
                        <td className="px-4 py-3 text-xs text-gray-500 dark:text-gray-400 max-w-[180px] truncate" title={ot.rejection_note}>
                          {ot.rejection_note || (ot.reason && <span className="italic">{ot.reason}</span>) || "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ════════════════ USER ALLOWANCES SUB-TAB ════════════════ */}
          {subTab === "assignments" && isAdmin && <SalaryAssignmentsTab />}

          {/* ════════════════ SETTINGS SUB-TAB ════════════════ */}
          {subTab === "settings" && isAdmin && (
            <div className="p-5">
              {salarySettings ? (
                <SettingsSection
                  settings={salarySettings}
                  loading={loading}
                  onSave={async (s) => { await saveSalarySettings(s); }}
                />
              ) : (
                <div className="py-16 text-center text-gray-400">
                  <i className="mgc_loading_4_line text-3xl animate-spin block mb-3" />
                  Loading salary settings...
                </div>
              )}
            </div>
          )}
        </div>

        {/* ── Salary Slip Modal ── */}
        {viewSlip && <SalarySlip record={viewSlip} onClose={() => setViewSlip(null)} />}

        {/* ── Disburse Confirmation Modal ── */}
        <DisburseModal
          isOpen={showDisburseModal}
          onClose={() => setShowDisburseModal(false)}
          onConfirm={handleProcess}
          selectedRecords={selectedRecordsForDisburse}
          ngoFundBalance={ngoFundBalance}
          paymentMode={paymentMode}
          setPaymentMode={setPaymentMode}
          paymentDate={disburseDate}
          setPaymentDate={setDisburseDate}
          processing={processing}
          salaryAssignments={[]}
          salaryAssignableUsers={salaryAssignableUsers}
        />
      </div>
    </>
  );
};

export default VolunteerSalaryApp;
