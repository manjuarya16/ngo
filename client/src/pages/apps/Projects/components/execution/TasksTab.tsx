import { useState } from "react";
import type {
  ProjectTask,
  TasksTabProps,
} from "@/interface/projectManagementInterface";
import { showErrorAlert } from "@/utils/swalAlert";

const priorityBadge = (p?: string) => {
  if (p === "high")   return "bg-danger/20 text-danger";
  if (p === "medium") return "bg-warning/20 text-warning";
  return "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300";
};

const statusBadge = (s?: string) => {
  if (s === "completed")  return "bg-success/20 text-success";
  if (s === "in_progress")return "bg-info/20 text-info";
  if (s === "cancelled")  return "bg-danger/20 text-danger";
  if (s === "on_hold")    return "bg-warning/20 text-warning";
  return "bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-300";
};

const emptyTask = (): Partial<ProjectTask> => ({
  task_title: "",
  assigned_to: "",
  assignee_name: "",
  category: "",
  due_date: "",
  priority: "medium",
  status: "todo",
  estimated_hours: "",
  actual_hours: "",
  task_description: "",
});

const TasksTab = ({ tasks, team, onAdd, onUpdate, onDelete }: TasksTabProps) => {
  const [form, setForm] = useState<Partial<ProjectTask>>(emptyTask());
  const [editIndex, setEditIndex] = useState<number | null>(null);

  const assigneeOptions = team
    .filter((m) => m.status !== "inactive" && m.volunteer_id)
    .map((m) => ({
      label: m.member_name || m.role || String(m.volunteer_id),
      value: String(m.volunteer_id || ""),
    }));

  const handleAdd = () => {
    if (!form.task_title?.trim()) {
      showErrorAlert("Validation Error", "Task title is required");
      return;
    }
    if (!form.due_date) {
      showErrorAlert("Validation Error", "Due date is required");
      return;
    }
    onAdd();
    onUpdate(tasks.length, { ...form, is_deleted: false } as ProjectTask);
    setForm(emptyTask());
  };

  const openEdit = (index: number) => {
    setEditIndex(index);
    setForm({ ...tasks[index] });
  };

  const saveEdit = () => {
    if (editIndex === null) return;
    if (!form.task_title?.trim()) {
      showErrorAlert("Validation Error", "Task title is required");
      return;
    }
    onUpdate(editIndex, { ...tasks[editIndex], ...form } as ProjectTask);
    setEditIndex(null);
    setForm(emptyTask());
  };

  const cancelEdit = () => {
    setEditIndex(null);
    setForm(emptyTask());
  };

  return (
    <div className="space-y-6">
      {/* ── Add / Edit Form ── */}
      <div className="border rounded-lg p-4 dark:border-gray-700 bg-slate-50 dark:bg-slate-800/40">
        <h4 className="font-medium text-sm mb-4">
          {editIndex !== null ? `Edit Task #${editIndex + 1}` : "Add New Task"}
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium mb-1">Task Title *</label>
            <input
              className="form-input w-full text-sm"
              placeholder="Task title"
              value={form.task_title || ""}
              onChange={(e) => setForm({ ...form, task_title: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Assigned To</label>
            <select
              className="form-select w-full text-sm"
              value={form.assigned_to || ""}
              onChange={(e) => {
                const opt = assigneeOptions.find((o) => o.value === e.target.value);
                setForm({ ...form, assigned_to: e.target.value, assignee_name: opt?.label || "" });
              }}
            >
              <option value="">Select volunteer</option>
              {assigneeOptions.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Category</label>
            <input
              className="form-input w-full text-sm"
              placeholder="e.g. Field Work, Admin"
              value={form.category || ""}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Due Date *</label>
            <input
              type="date"
              className="form-input w-full text-sm"
              value={form.due_date || ""}
              onChange={(e) => setForm({ ...form, due_date: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Priority</label>
            <select
              className="form-select w-full text-sm"
              value={form.priority || "medium"}
              onChange={(e) => setForm({ ...form, priority: e.target.value as ProjectTask["priority"] })}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Status</label>
            <select
              className="form-select w-full text-sm"
              value={form.status || "todo"}
              onChange={(e) => setForm({ ...form, status: e.target.value as ProjectTask["status"] })}
            >
              <option value="todo">Todo</option>
              <option value="in_progress">In Progress</option>
              <option value="on_hold">On Hold</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Estimated Hours</label>
            <input
              type="number"
              className="form-input w-full text-sm"
              value={form.estimated_hours || ""}
              onChange={(e) => setForm({ ...form, estimated_hours: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Actual Hours</label>
            <input
              type="number"
              className="form-input w-full text-sm"
              value={form.actual_hours || ""}
              onChange={(e) => setForm({ ...form, actual_hours: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Description / Remarks</label>
            <input
              className="form-input w-full text-sm"
              placeholder="Optional"
              value={form.task_description || ""}
              onChange={(e) => setForm({ ...form, task_description: e.target.value })}
            />
          </div>
        </div>
        <div className="flex justify-start gap-3 mt-6">
          {editIndex !== null && (
            <button type="button" onClick={cancelEdit} className="btn bg-dark/10 text-sm">
              Cancel
            </button>
          )}
          <button
            type="button"
            onClick={editIndex !== null ? saveEdit : handleAdd}
            className="btn bg-primary/20 text-primary text-sm hover:bg-primary hover:text-white flex items-center gap-2"
          >
            <i className={editIndex !== null ? "mgc_check_line" : "mgc_add_circle_line"} />
            {editIndex !== null ? "Save Changes" : "Add Task"}
          </button>
        </div>
      </div>

      {/* ── Listing Table ── */}
      <div className="border dark:border-gray-700 rounded-lg">
        <div className="flex items-center justify-between px-5 py-4 border-b dark:border-gray-700">
          <div>
            <p className="font-medium text-sm">Tasks</p>
            <p className="text-xs text-slate-500 mt-0.5">
              {tasks.filter((t) => !( t as any).is_deleted).length} task(s) · {tasks.filter((t) => t.status === "completed").length} completed
            </p>
          </div>
        </div>

        {tasks.filter((t) => !(t as any).is_deleted).length === 0 ? (
          <div className="py-10 text-center text-slate-400 text-sm">
            <i className="mgc_task_2_line text-3xl block mb-2" />
            No tasks added yet
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full divide-y divide-gray-200 dark:divide-gray-700 text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800">
                <tr>
                  {["#", "Title", "Assigned To", "Due Date", "Priority", "Status", "Est.h", "Act.h", "Actions"].map((h) => (
                    <th key={h} className="px-3 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {tasks.map((task, i) => {
                  if ((task as any).is_deleted) return null;
                  return (
                    <tr key={task.task_id || task.id || i} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="px-3 py-3 text-slate-400 text-xs">{i + 1}</td>
                      <td className="px-3 py-3 font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">
                        {task.task_title || "—"}
                        {task.task_description && (
                          <p className="text-xs text-slate-400 font-normal truncate max-w-[160px]">{task.task_description}</p>
                        )}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap text-slate-600 dark:text-slate-300">
                        {task.assignee_name || "—"}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap text-slate-600 dark:text-slate-300">
                        {task.due_date || "—"}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${priorityBadge(task.priority)}`}>
                          {task.priority || "medium"}
                        </span>
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${statusBadge(task.status)}`}>
                          {(task.status || "todo").replace("_", " ")}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-slate-500">{task.estimated_hours || "—"}</td>
                      <td className="px-3 py-3 text-slate-500">{task.actual_hours || "—"}</td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <button type="button" onClick={() => openEdit(i)} className="text-primary me-2" title="Edit">
                          <i className="mgc_edit_line text-lg" />
                        </button>
                        <button type="button" onClick={() => onDelete(i)} className="text-danger" title="Delete">
                          <i className="mgc_delete_line text-lg" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default TasksTab;
