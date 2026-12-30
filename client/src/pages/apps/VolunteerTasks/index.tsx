import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import { PageBreadcrumb } from "@/components";
import { API } from "@/config";
import {
  handleErrorResponse,
  handleSuccessResponse,
  showConfirmDialog,
} from "@/utils/swalAlert";
import { VolunteerTask } from "@/interface/volunteerInterface";
import useModuleAccess from "@/hooks/useModuleAccess";

const statusOptions = [
  { label: "Assigned", value: "assigned" },
  { label: "In Progress", value: "in_progress" },
  { label: "Completed", value: "completed" },
  { label: "Cancelled", value: "cancelled" },
];

const priorityOptions = [
  { label: "High", value: "high" },
  { label: "Medium", value: "medium" },
  { label: "Low", value: "low" },
];

const formatDate = (value?: string) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-IN");
};

const formatLabel = (value?: string) =>
  value
    ? value
        .split("_")
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(" ")
    : "-";

const VolunteerTasksApp: React.FC = () => {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<VolunteerTask[]>([]);
  const [loading, setLoading] = useState(false);
  const [updatingStatusId, setUpdatingStatusId] = useState<number | null>(null);
  const [updatingPriorityId, setUpdatingPriorityId] = useState<number | null>(
    null,
  );

  const { can_add, can_update, can_delete } =
    useModuleAccess("volunteer-tasks");

  const stats = useMemo(() => {
    const total = tasks.length;
    const assigned = tasks.filter((task) => task.status === "assigned").length;
    const completed = tasks.filter(
      (task) => task.status === "completed",
    ).length;
    const highPriority = tasks.filter(
      (task) => task.priority === "high",
    ).length;
    return { total, assigned, completed, highPriority };
  }, [tasks]);

  const fetchVolunteerTasks = async () => {
    setLoading(true);
    try {
      const response = await API.get("/volunteer-task/");
      setTasks(response.data?.data || []);
    } catch (error) {
      handleErrorResponse("Volunteer Task", "fetch", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVolunteerTasks();
  }, []);

  const handleDelete = async (id: number) => {
    const result = await showConfirmDialog(
      "Delete Volunteer Task?",
      "This action cannot be undone.",
    );
    if (!result.isConfirmed) return;

    try {
      const response = await API.delete(`/volunteer-task/delete/${id}`, {
        data: { updated_by: 1 },
      });
      handleSuccessResponse("Volunteer Task", "deleted", response);
      fetchVolunteerTasks();
    } catch (error) {
      handleErrorResponse("Volunteer Task", "delete", error);
    }
  };

  const handleStatusChange = async (task: VolunteerTask, status: string) => {
    if (!task.id || task.status === status) return;

    setUpdatingStatusId(task.id);
    const oldStatus = task.status;
    const today = new Date().toISOString().split("T")[0];

    setTasks((prev) =>
      prev.map((item) => (item.id === task.id ? { ...item, status } : item)),
    );

    try {
      const detailResponse = await API.get(`/volunteer-task/${task.id}`);
      const taskDetail = detailResponse.data?.data || task;

      const response = await API.put("/volunteer-task/update", {
        ...taskDetail,
        id: task.id,
        status,
        completion_date: status === "completed" ? today : null,
        updated_by: 1,
      });

      handleSuccessResponse("Volunteer Task Status", "updated", response);
      fetchVolunteerTasks();
    } catch (error) {
      setTasks((prev) =>
        prev.map((item) =>
          item.id === task.id ? { ...item, status: oldStatus } : item,
        ),
      );
      handleErrorResponse("Volunteer Task Status", "update", error);
    } finally {
      setUpdatingStatusId(null);
    }
  };

  const handlePriorityChange = async (
    task: VolunteerTask,
    priority: string,
  ) => {
    if (!task.id || task.priority === priority) return;

    setUpdatingPriorityId(task.id);
    const oldPriority = task.priority;

    setTasks((prev) =>
      prev.map((item) => (item.id === task.id ? { ...item, priority } : item)),
    );

    try {
      const detailResponse = await API.get(`/volunteer-task/${task.id}`);
      const taskDetail = detailResponse.data?.data || task;

      const response = await API.put("/volunteer-task/update", {
        ...taskDetail,
        id: task.id,
        priority,
        updated_by: 1,
      });

      handleSuccessResponse("Volunteer Task Priority", "updated", response);
      fetchVolunteerTasks();
    } catch (error) {
      setTasks((prev) =>
        prev.map((item) =>
          item.id === task.id ? { ...item, priority: oldPriority } : item,
        ),
      );
      handleErrorResponse("Volunteer Task Priority", "update", error);
    } finally {
      setUpdatingPriorityId(null);
    }
  };

  return (
    <>
      <PageBreadcrumb
        name="Volunteer Tasks"
        title="Volunteer Tasks"
        breadCrumbItems={["Apps", "Volunteer Tasks"]}
      />

      <div className="grid lg:grid-cols-4 md:grid-cols-2 grid-cols-1 gap-6 mb-6">
        {[
          {
            value: stats.total,
            label: "Total Tasks",
            icon: "mgc_task_2_line",
            border: "border-blue-500",
            bg: "bg-blue-100 dark:bg-blue-900/50",
            color: "text-blue-600 dark:text-blue-400",
          },
          {
            value: stats.assigned,
            label: "Assigned",
            icon: "mgc_user_follow_line",
            border: "border-green-500",
            bg: "bg-green-100 dark:bg-green-900/50",
            color: "text-green-600 dark:text-green-400",
          },
          {
            value: stats.completed,
            label: "Completed",
            icon: "mgc_check_circle_line",
            border: "border-purple-500",
            bg: "bg-purple-100 dark:bg-purple-900/50",
            color: "text-purple-600 dark:text-purple-400",
          },
          {
            value: stats.highPriority,
            label: "High Priority",
            icon: "mgc_alert_line",
            border: "border-red-500",
            bg: "bg-red-100 dark:bg-red-900/50",
            color: "text-red-600 dark:text-red-400",
          },
        ].map((c) => (
          <div key={c.label} className={`card border-b-4 ${c.border}`}>
            <div className="p-5">
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-gray-500 text-sm dark:text-gray-400 mb-1">
                    {c.label}
                  </p>
                  <h3 className="text-3xl font-bold text-gray-800 dark:text-gray-100">
                    {c.value}
                  </h3>
                </div>
                <div
                  className={`w-14 h-14 rounded-2xl inline-flex items-center justify-center ${c.bg}`}
                >
                  <i className={`${c.icon} text-3xl ${c.color}`}></i>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="flex flex-wrap justify-between items-center gap-2 p-6">
          <button
            onClick={() => navigate("/apps/volunteer-tasks/create")}
            className="btn bg-blue-600 text-white"
          >
            <i className="mgc_add_circle_line me-3"></i> Add Volunteer Task
          </button>
        </div>

        <div className="relative overflow-x-auto">
          <table className="w-full divide-y divide-gray-300 dark:divide-gray-700">
            <thead className="bg-slate-300 bg-opacity-20 border-t dark:bg-slate-800 divide-gray-300 dark:border-gray-700">
              <tr>
                <th className="py-3.5 ps-4 pe-3 text-left text-sm font-semibold text-gray-900 dark:text-gray-200">
                  ID
                </th>
                <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900 dark:text-gray-200">
                  Volunteer
                </th>
                <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900 dark:text-gray-200">
                  Task Title
                </th>
                <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900 dark:text-gray-200">
                  Priority
                </th>
                <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900 dark:text-gray-200">
                  Status
                </th>
                <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900 dark:text-gray-200">
                  Start Date
                </th>
                <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900 dark:text-gray-200">
                  Due Date
                </th>
                <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900 dark:text-gray-200">
                  Completion Date
                </th>
                <th className="px-3 py-3.5 text-center text-sm font-semibold text-gray-900 dark:text-gray-200">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {loading ? (
                <tr>
                  <td colSpan={9} className="py-2 text-center">
                    <div className="flex flex-col items-center justify-center py-10 gap-3">
                      <i className="mgc_loading_3_line text-4xl text-primary animate-spin" />
                      <p className="text-sm text-gray-400">Loading...</p>
                    </div>
                  </td>
                </tr>
              ) : tasks.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-4 text-center text-gray-500">
                    No volunteer tasks found
                  </td>
                </tr>
              ) : (
                tasks.map((task, index) => (
                  <tr key={task.id}>
                    <td className="whitespace-nowrap py-4 ps-4 pe-3 text-sm font-medium text-gray-900 dark:text-gray-200">
                      <b>{index + 1}</b>
                    </td>
                    <td className="whitespace-normal break-all min-w-[150px] px-3 py-4 text-sm text-gray-700 dark:text-gray-300">
                      {task.user_name || task.user_id || "-"}
                    </td>
                    <td className="whitespace-normal break-all min-w-[200px] px-3 py-4 text-sm font-medium text-gray-900 dark:text-gray-200">
                      {task.task_title || "-"}
                    </td>
                    <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-700 dark:text-gray-300">
                      <select
                        className="form-select min-w-[130px]"
                        value={task.priority || ""}
                        disabled={
                          updatingPriorityId === task.id ||
                          task.status === "completed"
                        }
                        onChange={(event) =>
                          handlePriorityChange(task, event.target.value)
                        }
                      >
                        <option value="">Select Priority</option>
                        {priorityOptions.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-700 dark:text-gray-300">
                      <select
                        className="form-select min-w-[150px]"
                        value={task.status || ""}
                        disabled={
                          updatingStatusId === task.id ||
                          task.status === "completed"
                        }
                        onChange={(event) =>
                          handleStatusChange(task, event.target.value)
                        }
                      >
                        <option value="">Select Status</option>
                        {statusOptions.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-700 dark:text-gray-300">
                      {formatDate(task.task_start_date)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-700 dark:text-gray-300">
                      {formatDate(task.due_date)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-700 dark:text-gray-300">
                      {formatDate(task.completion_date)}
                    </td>
                    <td className="whitespace-nowrap py-4 px-3 text-center text-sm font-medium">
                      <div className="flex items-center justify-center gap-1">
                        {can_update && (
                          <button
                            onClick={() =>
                              navigate(`/apps/volunteer-tasks/edit/${task.id}`)
                            }
                            disabled={task.status === "completed"}
                            title={
                              task.status === "completed"
                                ? "Completed tasks cannot be edited"
                                : "Edit"
                            }
                            className={`p-1.5 rounded-lg text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/30 transition-colors ${
                              task.status === "completed"
                                ? "opacity-50 cursor-not-allowed pointer-events-none"
                                : ""
                            }`}
                          >
                            <i className="mgc_edit_line text-base"></i>
                          </button>
                        )}
                        {can_delete && (
                          <button
                            onClick={() => handleDelete(task.id)}
                            disabled={task.status === "completed"}
                            title={
                              task.status === "completed"
                                ? "Completed tasks cannot be deleted"
                                : "Delete"
                            }
                            className={`p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors ${
                              task.status === "completed"
                                ? "opacity-50 cursor-not-allowed pointer-events-none"
                                : ""
                            }`}
                          >
                            <i className="mgc_delete_line text-base"></i>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
};

export default VolunteerTasksApp;
