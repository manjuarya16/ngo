import React from "react";
import { Field, Input, SelectField, Textarea } from "./FormComponents";
import { LEAVE_TYPES, HALF_DAY_OPTIONS, COMP_OD_TYPES } from "./constants";

interface LeaveModalProps {
  isOpen: boolean;
  onClose: () => void;
  leaveForm: any;
  setLeaveForm: any;
  formErrors: any;
  clearError: any;
  userOptions: any;
  handleApplyLeave: (e: React.FormEvent) => Promise<void>;
}

export const ApplyLeaveModal: React.FC<LeaveModalProps> = ({
  isOpen,
  onClose,
  leaveForm,
  setLeaveForm,
  formErrors,
  clearError,
  userOptions,
  handleApplyLeave,
}) => {
  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await handleApplyLeave(e);
    // If no validation errors occurred (formErrors empty after submit), close the modal
    // In our index.tsx, if save succeeds, it alerts and resets form.
    // We can let the parent decide, or close it when done successfully.
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-2xl w-full max-w-lg overflow-hidden border border-gray-200/50 dark:border-gray-800/50 animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between px-6 py-4.5 border-b border-gray-150 dark:border-gray-800">
          <div>
            <h3 className="text-base font-bold text-gray-800 dark:text-gray-100">Apply for Leave</h3>
            <p className="text-xs text-gray-400 mt-0.5">Submit your leave application for coordinator approval.</p>
          </div>
          <button type="button" onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
            <i className="mgc_close_line text-2xl" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          <div className="grid md:grid-cols-2 gap-4">
            <Field label="Leave Type" required error={formErrors["leave_type"]}>
              <SelectField name="leave_type" value={leaveForm.leave_type}
                onChange={(e) => { clearError("leave_type"); setLeaveForm((prev: any) => ({ ...prev, leave_type: e.target.value })); }}
                options={LEAVE_TYPES} />
            </Field>
            <Field label="Half Day Option" error={formErrors["half_day"]}>
              <SelectField name="half_day" value={leaveForm.half_day}
                onChange={(e) => { clearError("half_day"); setLeaveForm((prev: any) => ({ ...prev, half_day: e.target.value })); }}
                options={HALF_DAY_OPTIONS} />
            </Field>
            <Field label="From Date" required error={formErrors["from_date"]}>
              <Input name="from_date" type="date" value={leaveForm.from_date}
                min={new Date().toISOString().slice(0, 10)}
                onChange={(e) => { clearError("from_date"); clearError("to_date"); setLeaveForm((prev: any) => ({ ...prev, from_date: e.target.value, to_date: "" })); }} />
            </Field>
            <Field label="To Date" required error={formErrors["to_date"]}>
              <Input name="to_date" type="date" value={leaveForm.to_date}
                onChange={(e) => { clearError("to_date"); setLeaveForm((prev: any) => ({ ...prev, to_date: e.target.value })); }}
                min={leaveForm.from_date || undefined} />
            </Field>
          </div>
          <Field label="Reason / Description" required error={formErrors["reason"]}>
            <Textarea name="reason" value={leaveForm.reason}
              onChange={(e) => { clearError("reason"); setLeaveForm((prev: any) => ({ ...prev, reason: e.target.value })); }}
              placeholder="Explain the reason briefly..." rows={2} required />
          </Field>
          <div className="grid md:grid-cols-2 gap-4">
            <Field label="Emergency Contact" error={formErrors["contact_during_leave"]}>
              <Input name="contact_during_leave" value={leaveForm.contact_during_leave}
                onChange={(e) => { clearError("contact_during_leave"); setLeaveForm((prev: any) => ({ ...prev, contact_during_leave: e.target.value })); }}
                placeholder="Mobile number" />
            </Field>
            <Field label="Reporting Approver" error={formErrors["reporting_to"]}>
              <SelectField name="reporting_to" value={leaveForm.reporting_to}
                onChange={(e) => { clearError("reporting_to"); setLeaveForm((prev: any) => ({ ...prev, reporting_to: e.target.value })); }}
                options={userOptions.map((o: any) => ({ label: `${o.label} (Coordinator)`, value: String(o.value) }))}
                placeholder="Select Approver..." />
            </Field>
          </div>
          <div className="flex justify-end gap-2.5 mt-4 pt-4 border-t border-gray-150 dark:border-gray-800">
            <button type="button" onClick={onClose}
              className="px-4 py-2 text-sm font-medium rounded-md border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 hover:bg-gray-50">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 text-sm font-semibold rounded-md bg-primary text-white hover:opacity-90">
              Submit Request
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};


interface CompOdModalProps {
  isOpen: boolean;
  onClose: () => void;
  compForm: any;
  setCompForm: any;
  formErrors: any;
  clearError: any;
  handleApplyCompOd: (e: React.FormEvent) => Promise<void>;
}

export const ApplyCompOdModal: React.FC<CompOdModalProps> = ({
  isOpen,
  onClose,
  compForm,
  setCompForm,
  formErrors,
  clearError,
  handleApplyCompOd,
}) => {
  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await handleApplyCompOd(e);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-2xl w-full max-w-lg overflow-hidden border border-gray-200/50 dark:border-gray-800/50 animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between px-6 py-4.5 border-b border-gray-150 dark:border-gray-800">
          <div>
            <h3 className="text-base font-bold text-gray-800 dark:text-gray-100">Comp Off &amp; On Duty Request</h3>
            <p className="text-xs text-gray-400 mt-0.5">Submit request for compensatory off or outdoor duties.</p>
          </div>
          <button type="button" onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
            <i className="mgc_close_line text-2xl" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          <Field label="Request Type" required error={formErrors["request_type"]}>
            <SelectField name="request_type" value={compForm.request_type}
              onChange={(e) => { clearError("request_type"); setCompForm((prev: any) => ({ ...prev, request_type: e.target.value })); }}
              options={COMP_OD_TYPES} />
          </Field>
          <div className="grid md:grid-cols-2 gap-4">
            <Field label="Date Worked (Comp Off)" required error={formErrors["date_worked"]}>
              <Input name="date_worked" type="date" value={compForm.date_worked}
                onChange={(e) => { clearError("date_worked"); clearError("avail_comp_off_on"); setCompForm((prev: any) => ({ ...prev, date_worked: e.target.value, avail_comp_off_on: "" })); }} />
            </Field>
            <Field label="Avail Comp Off On" required error={formErrors["avail_comp_off_on"]}>
              <Input name="avail_comp_off_on" type="date" value={compForm.avail_comp_off_on}
                onChange={(e) => { clearError("avail_comp_off_on"); setCompForm((prev: any) => ({ ...prev, avail_comp_off_on: e.target.value })); }}
                min={compForm.date_worked ? (() => { const d = new Date(compForm.date_worked); d.setDate(d.getDate() + 1); return d.toISOString().slice(0, 10); })() : undefined} />
            </Field>
          </div>
          <Field label="Location / Camp Name" error={formErrors["location_project"]}>
            <Input name="location_project" value={compForm.location_project}
              onChange={(e) => { clearError("location_project"); setCompForm((prev: any) => ({ ...prev, location_project: e.target.value })); }}
              placeholder="E.g. Pune Rural Outreach Camp" />
          </Field>
          <Field label="Purpose / Remarks" required error={formErrors["purpose_remarks"]}>
            <Textarea name="purpose_remarks" value={compForm.purpose_remarks}
              onChange={(e) => { clearError("purpose_remarks"); setCompForm((prev: any) => ({ ...prev, purpose_remarks: e.target.value })); }}
              placeholder="Detail the work done or outreach campaign purpose..." rows={2} required />
          </Field>
          <div className="flex justify-end gap-2.5 mt-4 pt-4 border-t border-gray-150 dark:border-gray-800">
            <button type="button" onClick={onClose}
              className="px-4 py-2 text-sm font-medium rounded-md border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 hover:bg-gray-50">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 text-sm font-semibold rounded-md bg-primary text-white hover:opacity-90">
              Submit Request
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};


interface OvertimeModalProps {
  isOpen: boolean;
  onClose: () => void;
  overtimeForm: any;
  setOvertimeForm: any;
  formErrors: any;
  clearError: any;
  onSubmitOvertime: (formData: any) => Promise<void>;
}

export const RequestOvertimeModal: React.FC<OvertimeModalProps> = ({
  isOpen,
  onClose,
  overtimeForm,
  setOvertimeForm,
  formErrors,
  clearError,
  onSubmitOvertime,
}) => {
  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSubmitOvertime(overtimeForm);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-2xl w-full max-w-lg overflow-hidden border border-gray-200/50 dark:border-gray-800/50 animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between px-6 py-4.5 border-b border-gray-150 dark:border-gray-800">
          <div>
            <h3 className="text-base font-bold text-gray-800 dark:text-gray-100">Request Overtime</h3>
            <p className="text-xs text-gray-400 mt-0.5">Submit overtime claim record for coordination review.</p>
          </div>
          <button type="button" onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
            <i className="mgc_close_line text-2xl" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          <div className="grid md:grid-cols-2 gap-4">
            <Field label="Date Worked" required error={formErrors["ot_date"]}>
              <Input name="ot_date" type="date" value={overtimeForm.ot_date}
                max={new Date().toISOString().slice(0, 10)}
                onChange={(e) => { clearError("ot_date"); setOvertimeForm((prev: any) => ({ ...prev, ot_date: e.target.value })); }} />
            </Field>
            <Field label="Expected Out Time" required error={formErrors["expected_out_time"]}>
              <Input name="expected_out_time" type="time" value={overtimeForm.expected_out_time}
                onChange={(e) => { clearError("expected_out_time"); setOvertimeForm((prev: any) => ({ ...prev, expected_out_time: e.target.value })); }} />
            </Field>
            <Field label="Actual In Time" required error={formErrors["in_time"]}>
              <Input name="in_time" type="time" value={overtimeForm.in_time}
                onChange={(e) => { clearError("in_time"); setOvertimeForm((prev: any) => ({ ...prev, in_time: e.target.value })); }} />
            </Field>
            <Field label="Actual Out Time" required error={formErrors["out_time"]}>
              <Input name="out_time" type="time" value={overtimeForm.out_time}
                onChange={(e) => { clearError("out_time"); setOvertimeForm((prev: any) => ({ ...prev, out_time: e.target.value })); }} />
            </Field>
          </div>
          <Field label="Overtime Hours Claimed (Max 16h)" required error={formErrors["ot_hours"]}>
            <Input name="ot_hours" type="number" min="0.5" max="16" step="0.5" className="[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none" value={overtimeForm.ot_hours}
              onChange={(e) => { clearError("ot_hours"); setOvertimeForm((prev: any) => ({ ...prev, ot_hours: Number(e.target.value) })); }}
              placeholder="E.g. 2" />
          </Field>
          <Field label="Activity Reason / Notes" required error={formErrors["reason"]}>
            <Textarea name="reason" value={overtimeForm.reason}
              onChange={(e) => { clearError("reason"); setOvertimeForm((prev: any) => ({ ...prev, reason: e.target.value })); }}
              placeholder="Details of the overtime work done..." rows={2} required />
          </Field>
          <div className="flex justify-end gap-2.5 mt-4 pt-4 border-t border-gray-150 dark:border-gray-800">
            <button type="button" onClick={onClose}
              className="px-4 py-2 text-sm font-medium rounded-md border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 hover:bg-gray-50">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 text-sm font-semibold rounded-md bg-primary text-white hover:opacity-90">
              Submit Overtime Claim
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
