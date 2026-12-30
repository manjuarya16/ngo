export type VolunteerAttendanceStatus =
  | "full_day"
  | "half_day"
  | "first_half"
  | "second_half"
  | "absent"
  | "leave"
  | "wfh";

export interface IVolunteerAttendance {
  id?: number;
  user_id: number;
  attendance_date: string;
  attendance_status: VolunteerAttendanceStatus;
  in_time?: string;
  out_time?: string;
  total_hours?: number;
  remarks?: string;
  created_by?: number;
  updated_by?: number;
}

export interface IVolunteerAttendanceMonthlyFilter {
  month: number;
  year: number;
  user_id?: number;
  day?: number;
}

export interface ISalaryPayrollFilters {
  month?: string;
  type?: string;
  status?: string;
  search?: string;
}

export interface ISalaryProcessPayload {
  month: string;
  user_ids: number[];
  payment_mode: string;
  payment_date?: string;
  updated_by?: number;
}
