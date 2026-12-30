import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

// components
import { PageBreadcrumb } from "../../../../components";
import {
  handleErrorResponse,
  handleSuccessResponse,
  showWarningAlert,
} from "@/utils/swalAlert";

import { API } from "@/config";
import { useVolunteerStore } from "@/store";
import { editFields } from "./fields";
import { FormField } from "./data";

const formatDateForInput = (value?: string | null) => {
  if (!value) return "";
  return value.includes("T") ? value.split("T")[0] : value;
};

const validateTaskDates = (data: any) => {
  const errors: Record<string, string> = {};

  if (!data.task_start_date) {
    errors.task_start_date = "Start date is required";
  }

  if (
    data.task_start_date &&
    data.due_date &&
    data.due_date < data.task_start_date
  ) {
    errors.due_date = "Due date cannot be before start date";
  }

  if (
    data.task_start_date &&
    data.completion_date &&
    data.completion_date < data.task_start_date
  ) {
    errors.completion_date = "Completion date cannot be before start date";
  }

  if (
    data.due_date &&
    data.completion_date &&
    data.completion_date < data.due_date
  ) {
    errors.completion_date = "Completion date cannot be before due date";
  }

  return errors;
};

const VolunteerTaskEdit = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const { fetchVolunteers, volunteers } = useVolunteerStore();

  const [formData, setFormData] = useState<any>({
    user_id: "",
    task_title: "",
    task_description: "",
    priority: "",
    status: "",
    task_start_date: "",
    due_date: "",
    completion_date: "",
    remarks: "",
    updated_by: 1,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    fetchVolunteers();
  }, [fetchVolunteers]);

  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const res = await API.get(`/volunteer-task/${id}`);
        if (res.data?.success) {
          const data = res.data.data || {};
          setFormData({
            ...data,
            task_start_date: formatDateForInput(data.task_start_date),
            due_date: formatDateForInput(data.due_date),
            completion_date: formatDateForInput(data.completion_date),
          });
        }
      } catch (err) {
        console.error(err);
      }
    };
    load();
  }, [id]);

  const handleChange = (e: React.ChangeEvent<any>) => {
    const { name, value, type } = e.target;
    setFormData((prev: any) => {
      const updated = {
        ...prev,
        [name]: type === "checkbox" ? e.target.checked : value,
      };
      if (name === "status" && value === "completed" && !prev.completion_date) {
        updated.completion_date = new Date().toISOString().split("T")[0];
      }
      if (name === "status" && value !== "completed") {
        updated.completion_date = "";
      }
      return updated;
    });
    setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handleSubmit = async () => {
    const validationErrors = validateTaskDates(formData);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      showWarningAlert(
        "Invalid Dates",
        Object.values(validationErrors)[0],
      );
      return;
    }

    try {
      const payload = { id, ...formData };
      const response = await API.put("/volunteer-task/update", payload);
      handleSuccessResponse("Volunteer Task", "updated", response);
      navigate("/apps/volunteer-tasks");
    } catch (error) {
      handleErrorResponse("Volunteer Task", "update", error);
    }
  };

  const handleCancel = () => {
    navigate("/apps/volunteer-tasks");
  };

  const volunteerOptions =
    volunteers?.map((v: any) => ({
      label:
        `${v.first_name || ""} ${v.last_name || ""}`.trim() +
        (v.volunteer_code ? ` (${v.volunteer_code})` : "") ||
        v.email ||
        `Volunteer #${v.id}`,
      value: v.user_id ? Number(v.user_id) : Number(v.id),
    })) || [];

  const fieldsWithOptions = editFields.map((f: any) =>
    f.key === "user_id" ? { ...f, options: volunteerOptions } : f,
  );

  return (
    <>
      <PageBreadcrumb
        name="Edit Volunteer Task"
        title="Edit Volunteer Task"
        breadCrumbItems={["Volunteer Tasks", "Edit Volunteer Task"]}
      />

      <div className="grid lg:grid-cols-1 gap-6">
        <div className="card p-6">
          <div className="flex justify-between items-center mb-4">
            <p className="card-title">Task Information</p>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {fieldsWithOptions
              .filter((f: any) => f.key !== "completion_date")
              .sort((a: any, b: any) => (a.order ?? 0) - (b.order ?? 0))
              .map((field: any) => (
                <FormField
                  key={field.key}
                  field={field}
                  value={formData[field.key] || ""}
                  onChange={handleChange}
                  error={errors[field.key]}
                  disabled={formData.status === "completed"}
                />
              ))}
          </div>
        </div>

        <div className="mt-5 flex justify-start gap-3">
          <button
            type="button"
            onClick={handleSubmit}
            className="inline-flex items-center rounded-md border border-transparent bg-green-500 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-green-600"
          >
            Update
          </button>

          <button
            type="button"
            onClick={handleCancel}
            className="inline-flex items-center rounded-md border border-transparent bg-gray-400 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-gray-500"
          >
            Cancel
          </button>
        </div>
      </div>
    </>
  );
};

export default VolunteerTaskEdit;
