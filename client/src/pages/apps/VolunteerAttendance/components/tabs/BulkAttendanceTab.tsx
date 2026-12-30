import React, { useState, useEffect, useMemo } from "react";
import { useUserStore, useVolunteerAttendanceStore, useAuthStore, useRoleStore } from "@/store";
import { StatusBadge } from "../FormComponents";
import { ATTENDANCE_OPTIONS, formatLocalDate } from "../constants";
import { computeStatusFromTimes, getUserDetails } from "../../attendanceUILogic";
import Swal from "sweetalert2";

const BulkAttendanceTab: React.FC = () => {
  const { users, fetchUsers } = useUserStore();
  const { roles, fetchRoles } = useRoleStore();
  const { user: currentUser } = useAuthStore();
  const { attendance, fetchAttendance, saveAttendance, fetchDashboardMetrics, settings } = useVolunteerAttendanceStore();

  const [selectedDate, setSelectedDate] = useState<string>(formatLocalDate(new Date()));
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("All Types");
  const [selectedUserIds, setSelectedUserIds] = useState<Record<number, boolean>>({});
  const [gridStatuses, setGridStatuses] = useState<Record<number, string>>({});
  const [gridRemarks, setGridRemarks] = useState<Record<number, string>>({});
  const [isSaving, setIsSaving] = useState(false);

  // Fetch users, roles and attendance
  useEffect(() => {
    fetchUsers(1, 1000); // load all users
    fetchRoles();
  }, [fetchUsers, fetchRoles]);

  useEffect(() => {
    if (!selectedDate) return;
    const parts = selectedDate.split("-");
    if (parts.length === 3) {
      const year = Number(parts[0]);
      const month = Number(parts[1]);
      const day = Number(parts[2]);
      fetchAttendance("admin", { year, month, day });
    }
  }, [selectedDate, fetchAttendance]);

  // Track which users self-submitted attendance (created_by === user_id)
  const selfSubmittedUserIds = useMemo(() => {
    const set = new Set<number>();
    attendance.forEach((record) => {
      if (
        record.attendance_date &&
        record.attendance_date.slice(0, 10) === selectedDate &&
        record.created_by === record.user_id
      ) {
        set.add(record.user_id);
      }
    });
    return set;
  }, [attendance, selectedDate]);

  // Sync existing attendance records for the selected date
  useEffect(() => {
    const newStatuses: Record<number, string> = {};
    const newRemarks: Record<number, string> = {};
    const newSelected: Record<number, boolean> = {};

    // For users who already have attendance records on this date, populate state
    attendance.forEach((record) => {
      if (record.attendance_date && record.attendance_date.slice(0, 10) === selectedDate) {
        newStatuses[record.user_id] = record.attendance_status;
        newRemarks[record.user_id] = record.remarks || "";
        // Only auto-check if NOT self-submitted
        if (record.created_by !== record.user_id) {
          newSelected[record.user_id] = true;
        }
      }
    });

    setGridStatuses(newStatuses);
    setGridRemarks(newRemarks);
    setSelectedUserIds(newSelected);
  }, [attendance, selectedDate]);

  // Handle individual user status change
  const handleStatusChange = (userId: number, status: string) => {
    setGridStatuses((prev) => ({ ...prev, [userId]: status }));
    // Auto-select row if status changes
    setSelectedUserIds((prev) => ({ ...prev, [userId]: true }));
  };

  // Handle individual user remarks change
  const handleRemarksChange = (userId: number, remarks: string) => {
    setGridRemarks((prev) => ({ ...prev, [userId]: remarks }));
    // Auto-select row if remarks change
    setSelectedUserIds((prev) => ({ ...prev, [userId]: true }));
  };

  // Toggle selection for a single row
  const toggleSelectRow = (userId: number) => {
    setSelectedUserIds((prev) => ({ ...prev, [userId]: !prev[userId] }));
  };

  // Helper to get user type/role details
  const getUserMeta = (userId: number) => {
    return getUserDetails(userId, users, roles);
  };

  // Filter users based on search query and type filter
  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      // Exclude inactive user status
      if (u.status === false) return false;

      const nameMatch = (u.name || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
                        (u.email || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
                        String(u.id).includes(searchQuery);

      const meta = getUserDetails(u.id, users, roles);
      const typeMatch = typeFilter === "All Types" || 
                        (typeFilter === "Staff" && meta.userType === "Staff") ||
                        (typeFilter === "Volunteer" && meta.userType === "Volunteer") ||
                        (typeFilter === "Worker" && meta.userType === "Worker");

      return nameMatch && typeMatch;
    });
  }, [users, roles, searchQuery, typeFilter]);

  // Bulk set action for all currently selected users (skip self-submitted)
  const handleBulkSetStatus = (status: string) => {
    const updatedStatuses = { ...gridStatuses };

    filteredUsers.forEach((u) => {
      if (!selfSubmittedUserIds.has(u.id) && selectedUserIds[u.id]) {
        updatedStatuses[u.id] = status;
      }
    });

    setGridStatuses(updatedStatuses);
  };

  // Select all visible filtered users (excluding self-submitted)
  const isAllSelected = filteredUsers.length > 0 && filteredUsers.every((u) => selfSubmittedUserIds.has(u.id) || selectedUserIds[u.id]);
  
  const handleSelectAll = () => {
    const updatedSelected = { ...selectedUserIds };
    if (isAllSelected) {
      filteredUsers.forEach((u) => {
        if (!selfSubmittedUserIds.has(u.id)) updatedSelected[u.id] = false;
      });
    } else {
      filteredUsers.forEach((u) => {
        if (!selfSubmittedUserIds.has(u.id)) updatedSelected[u.id] = true;
      });
    }
    setSelectedUserIds(updatedSelected);
  };

  const getSelectedCount = () => {
    return filteredUsers.filter((u) => selectedUserIds[u.id]).length;
  };

  // Save selected records
  const handleSaveBulk = async () => {
    const selectedUsersToSave = filteredUsers.filter((u) => !selfSubmittedUserIds.has(u.id) && selectedUserIds[u.id]);
    if (selectedUsersToSave.length === 0) {
      Swal.fire("Selection Empty", "Please select at least one member to save attendance.", "warning");
      return;
    }

    setIsSaving(true);
    let successCount = 0;
    let failCount = 0;

    try {
      const promises = selectedUsersToSave.map(async (u) => {
        const status = (gridStatuses[u.id] || "full_day") as any;
        
        // Compute standard shift in/out time based on status
        let inTime = null;
        let outTime = null;
        if (status !== "absent" && status !== "leave") {
          const officeStart = settings?.office_start_time?.slice(0, 5) || "09:30";
          const officeEnd = settings?.office_end_time?.slice(0, 5) || "18:00";
          
          if (status === "first_half") {
            inTime = officeStart;
            outTime = "13:30"; // standard mid-day split
          } else if (status === "second_half") {
            inTime = "13:30";
            outTime = officeEnd;
          } else {
            inTime = officeStart;
            outTime = officeEnd;
          }
        }

        const payload = {
          user_id: u.id,
          attendance_date: selectedDate,
          attendance_status: status,
          remarks: gridRemarks[u.id] || null,
          in_time: inTime,
          out_time: outTime,
          created_by: currentUser?.id || 1,
          updated_by: currentUser?.id || 1,
        };

        try {
          await saveAttendance("admin", payload);
          successCount++;
        } catch (err) {
          console.error(`Failed to save attendance for user ${u.name || u.id}`, err);
          failCount++;
        }
      });

      await Promise.all(promises);

      Swal.fire({
        icon: failCount > 0 ? "warning" : "success",
        title: "Bulk Save Complete",
        text: `Successfully saved attendance for ${successCount} member(s).${failCount > 0 ? ` Failed for ${failCount} member(s).` : ""}`,
      });

      // Refresh metrics and attendance
      fetchDashboardMetrics();
      const parts = selectedDate.split("-");
      fetchAttendance("admin", {
        year: Number(parts[0]),
        month: Number(parts[1]),
        day: Number(parts[2]),
      });
    } catch (error) {
      Swal.fire("Error", "An unexpected error occurred during bulk save.", "error");
    } finally {
      setIsSaving(false);
    }
  };

  const getUserInitials = (name: string) => {
    if (!name) return "?";
    return name
      .split(" ")
      .map((n) => n[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();
  };

  return (
    <div className="card">
      {/* ── GRID CONTROLS & FILTERING ── */}
      <div className="p-5 border-b dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/30">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-1">
                Attendance Date
              </label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="form-input text-sm border-gray-300 dark:border-gray-600 rounded-lg shadow-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-1">
                Search Members
              </label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Name, email or ID..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="form-input text-sm border-gray-300 dark:border-gray-600 rounded-lg shadow-sm w-56 pe-10"
                />
                <span className="absolute inset-y-0 end-3 flex items-center text-gray-400 pointer-events-none">
                  <i className="mgc_search_line text-base" />
                </span>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-1">
                User Type
              </label>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="form-select text-sm border-gray-300 dark:border-gray-600 rounded-lg shadow-sm w-36"
              >
                {["All Types", "Staff", "Volunteer", "Worker"].map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end lg:self-center">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400 me-2">
              Bulk Status (Selected):
            </span>
            <div className="inline-flex rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-0.5 bg-white dark:bg-gray-800">
              <button
                type="button"
                onClick={() => handleBulkSetStatus("full_day")}
                disabled={getSelectedCount() === 0}
                className="px-3 py-1.5 text-xs font-semibold rounded-md text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/20 disabled:opacity-40 transition-colors"
              >
                Full Day
              </button>
              <button
                type="button"
                onClick={() => handleBulkSetStatus("first_half")}
                disabled={getSelectedCount() === 0}
                className="px-3 py-1.5 text-xs font-semibold rounded-md text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/20 disabled:opacity-40 transition-colors"
              >
                First Half
              </button>
              <button
                type="button"
                onClick={() => handleBulkSetStatus("second_half")}
                disabled={getSelectedCount() === 0}
                className="px-3 py-1.5 text-xs font-semibold rounded-md text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/20 disabled:opacity-40 transition-colors"
              >
                Second Half
              </button>
              <button
                type="button"
                onClick={() => handleBulkSetStatus("absent")}
                disabled={getSelectedCount() === 0}
                className="px-3 py-1.5 text-xs font-semibold rounded-md text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20 disabled:opacity-40 transition-colors"
              >
                Absent
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── GRID TABLE ── */}
      <div className="relative overflow-x-auto">
        <table className="w-full divide-y divide-gray-200 dark:divide-gray-700 text-sm">
          <thead className="bg-gray-100/75 dark:bg-gray-800/50">
            <tr>
              <th className="px-5 py-3 text-left w-12">
                <input
                  type="checkbox"
                  checked={isAllSelected}
                  onChange={handleSelectAll}
                  className="form-checkbox h-4.5 w-4.5 text-primary border-gray-300 dark:border-gray-600 rounded cursor-pointer"
                />
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Member
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 w-28">
                Type
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 w-96">
                Attendance Status
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Activity Remarks
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-700 bg-white dark:bg-gray-900">
            {filteredUsers.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-12 text-center text-gray-400 dark:text-gray-500">
                  <i className="mgc_user_3_line text-4xl block mb-2 opacity-40" />
                  No members found matching filters.
                </td>
              </tr>
            ) : (
              filteredUsers.map((u) => {
                const isSelfSubmitted = selfSubmittedUserIds.has(u.id);
                const isSelected = !isSelfSubmitted && !!selectedUserIds[u.id];
                const activeStatus = gridStatuses[u.id] || "full_day";
                const remarksValue = gridRemarks[u.id] || "";
                
                const initials = getUserInitials(u.name || "");
                const meta = getUserMeta(u.id);
                
                const isStaff = meta.userType === "Staff";
                const isVolunteer = meta.userType === "Volunteer";
                
                const typeBadgeCls = isStaff
                  ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
                  : isVolunteer
                  ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
                  : "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400";

                const typeLabel = meta.userType;

                return (
                  <tr
                    key={u.id}
                    className={`transition-colors ${
                      isSelfSubmitted
                        ? "opacity-60 bg-gray-50 dark:bg-gray-800/40"
                        : isSelected
                        ? "bg-primary/5 dark:bg-primary/5 hover:bg-gray-50/50 dark:hover:bg-gray-800/20"
                        : "hover:bg-gray-50/50 dark:hover:bg-gray-800/20"
                    }`}
                  >
                    <td className="px-5 py-4.5">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        disabled={isSelfSubmitted}
                        onChange={() => !isSelfSubmitted && toggleSelectRow(u.id)}
                        className="form-checkbox h-4.5 w-4.5 text-primary border-gray-300 dark:border-gray-600 rounded cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
                      />
                    </td>
                    <td className="px-4 py-4.5">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300 border border-gray-200 dark:border-gray-700`}
                        >
                          {initials}
                        </div>
                        <div>
                          <div className="text-sm font-semibold text-gray-800 dark:text-gray-100 whitespace-nowrap">
                            {u.name || u.email}
                          </div>
                          <div className="text-xs text-gray-400">{meta.roleName || "Member"}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4.5">
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${typeBadgeCls}`}>
                        {typeLabel}
                      </span>
                    </td>
                    <td className="px-4 py-4.5">
                      {isSelfSubmitted ? (
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400">
                            <i className="mgc_lock_line text-xs" /> Self-submitted
                          </span>
                          <span className="text-xs text-gray-500 dark:text-gray-400 capitalize">{activeStatus.replace("_", " ")}</span>
                        </div>
                      ) : (
                        <div className="flex gap-1 bg-gray-100/80 dark:bg-gray-800/80 p-0.5 rounded-lg w-fit border border-gray-200/50 dark:border-gray-700/50">
                          {[
                            { val: "full_day", label: "Full Day", activeCls: "bg-emerald-600 text-white shadow-sm ring-1 ring-emerald-500" },
                            { val: "first_half", label: "1st Half", activeCls: "bg-blue-600 text-white shadow-sm ring-1 ring-blue-500" },
                            { val: "second_half", label: "2nd Half", activeCls: "bg-indigo-600 text-white shadow-sm ring-1 ring-indigo-500" },
                            { val: "absent", label: "Absent", activeCls: "bg-rose-600 text-white shadow-sm ring-1 ring-rose-500" },
                          ].map((opt) => {
                            const isActive =
                              activeStatus === opt.val ||
                              (opt.val === "full_day" && activeStatus === "present") ||
                              (opt.val === "first_half" && activeStatus === "half_day");
                            return (
                              <button
                                key={opt.val}
                                type="button"
                                onClick={() => handleStatusChange(u.id, opt.val)}
                                className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all duration-150 whitespace-nowrap ${
                                  isActive
                                    ? opt.activeCls
                                    : "text-gray-500 hover:text-gray-800 dark:hover:text-gray-200"
                                }`}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-4.5">
                      <input
                        type="text"
                        placeholder="E.g. Camp volunteer duty"
                        value={remarksValue}
                        disabled={isSelfSubmitted}
                        onChange={(e) => handleRemarksChange(u.id, e.target.value)}
                        className="form-input text-xs w-full max-w-sm rounded-lg border-gray-300 dark:border-gray-600 shadow-sm focus:border-primary focus:ring-primary disabled:cursor-not-allowed disabled:bg-gray-100 dark:disabled:bg-gray-800"
                      />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* ── FOOTER SUBMIT ACTIONS ── */}
      <div className="p-5 border-t dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/30 flex justify-between items-center">
        <div className="text-sm font-medium text-gray-500 dark:text-gray-400">
          Selected: <span className="font-bold text-gray-800 dark:text-gray-100">{getSelectedCount()}</span> of{" "}
          <span className="font-bold text-gray-800 dark:text-gray-100">{filteredUsers.length}</span> member(s)
        </div>
        <button
          type="button"
          onClick={handleSaveBulk}
          disabled={getSelectedCount() === 0 || isSaving}
          className="btn bg-primary text-white hover:bg-primary/95 font-semibold text-sm px-6 py-2.5 flex items-center gap-2 rounded-lg shadow-md disabled:opacity-50 disabled:cursor-not-allowed transition-all"
        >
          {isSaving ? (
            <>
              <i className="mgc_loading_2_line animate-spin text-base" /> Saving Logs...
            </>
          ) : (
            <>
              <i className="mgc_check_line text-base font-bold" /> Save Attendance ({getSelectedCount()})
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default BulkAttendanceTab;
