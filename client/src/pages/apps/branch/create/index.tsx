import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

// components
import { FileUploader, PageBreadcrumb } from "../../../../components";
import { handleErrorResponse, handleSuccessResponse } from "@/utils/swalAlert";

import { useBranchStore } from "@/store";
import { editFields } from "../Edit/fields";
import { FormField } from "../Edit/data";

const BranchCreate = () => {
  const { createBranch, loading } = useBranchStore();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    city: "",
    state: "",
    pincode: "",
    phone: "",
    address_id: "",
    is_main: false,
    status: true,
    created_by: 1,
  });

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) => {
    const { name, value, type } = e.target as any;

    setFormData((prev) => ({
      ...prev,
      [name]:
        type === "checkbox" ? (e.target as HTMLInputElement).checked : value,
    }));
  };

  const handleSubmit = async () => {
    try {
      const payload = {
        name: formData.name,
        city: formData.city && formData.city !== "" ? formData.city : null,
        state: formData.state && formData.state !== "" ? formData.state : null,
        pincode:
          formData.pincode && formData.pincode !== "" ? formData.pincode : null,
        phone: formData.phone && formData.phone !== "" ? formData.phone : null,
        address_id:
          formData.address_id && formData.address_id !== ""
            ? formData.address_id
            : null,
        is_main: formData.is_main,
        status: formData.status,
        created_by: 1,
      };

      const response = await createBranch(payload);
      handleSuccessResponse("Branch", "created", response);
      navigate("/apps/branch");
    } catch (error) {
      console.log(error);
      handleErrorResponse("Branch", "create", error);
    }
  };

  const handleCancel = () => {
    navigate("/apps/branch");
  };

  return (
    <>
      <PageBreadcrumb
        name="Create Branch"
        title="Create Branch"
        breadCrumbItems={["Branch", "Create Branch"]}
      />

      <div className="grid  gap-6">
        {/* LEFT SIDE */}

        {/* RIGHT SIDE */}
        <div className=" space-y-6">
          <div className="card p-6">
            <div className="flex justify-between items-center mb-4">
              <p className="card-title">Branch Information</p>

              <div className="inline-flex items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-700 w-9 h-9">
                <i className="mgc_building_2_line"></i>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              {editFields
                .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
                .map((field) => (
                  <FormField
                    key={field.key}
                    field={field}
                    value={formData[field.key as keyof typeof formData] ?? ""}
                    onChange={handleChange}
                  />
                ))}
            </div>
          </div>
        </div>

        {/* BUTTONS */}
        <div className="lg:col-span-4 mt-5">
          <div className="flex justify-start gap-3">
            <button
              type="button"
              onClick={handleSubmit}
              disabled={loading}
              className="inline-flex items-center rounded-md border border-transparent bg-green-500 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-green-600 disabled:opacity-50"
            >
              {loading ? "Creating..." : "Create"}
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
      </div>
    </>
  );
};

export default BranchCreate;
