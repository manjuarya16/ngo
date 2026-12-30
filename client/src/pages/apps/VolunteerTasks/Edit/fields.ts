export const editFields = [
  {
    key: "user_id",
    label: "Volunteer",
    type: "dropdown",
    required: true,
    order: 1,
  },
  {
    key: "task_title",
    label: "Task Title",
    type: "text",
    required: true,
    order: 2,
  },
  {
    key: "task_description",
    label: "Task Description",
    type: "textarea",
    required: false,
    className: "md:col-span-2",
    order: 3,
  },
  {
    key: "priority",
    label: "Priority",
    type: "dropdown",
    required: true,
    options: [
      { label: "High", value: "high" },
      { label: "Medium", value: "medium" },
      { label: "Low", value: "low" },
    ],
    order: 4,
  },
  {
    key: "status",
    label: "Status",
    type: "dropdown",
    required: true,
    options: [
      { label: "Assigned", value: "assigned" },
      { label: "In Progress", value: "in_progress" },
      { label: "Completed", value: "completed" },
      { label: "Cancelled", value: "cancelled" },
    ],
    order: 5,
  },
  {
    key: "task_start_date",
    label: "Start Date",
    type: "date",
    required: true,
    order: 6,
  },
  {
    key: "due_date",
    label: "Due Date",
    type: "date",
    order: 7,
  },
  {
    key: "completion_date",
    label: "Completion Date",
    type: "date",
    className: "md:col-span-2",
    order: 8,
  },
  {
    key: "remarks",
    label: "Remarks",
    type: "textarea",
    className: "md:col-span-2",
    order: 9,
  },
];

export default editFields;
