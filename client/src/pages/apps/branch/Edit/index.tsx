import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { FileUploader, PageBreadcrumb } from "../../../../components";
import { handleErrorResponse, handleSuccessResponse } from "@/utils/swalAlert";
import { editFields } from "./fields";
import { FormField } from "./data";
import { useBranchStore } from "@/store";
import { branchSchema } from "@/schemas/branchSchema";
import { ZodError } from "zod";
import { BranchFormDataEdit } from "@/interface/branchInterface";

const BranchEdit = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { branches, getBranches, updateBranch } = useBranchStore();

  const [formData, setFormData] = useState<BranchFormDataEdit>({
    id: "",
    name: "",
    code: "",
    location: "",
    city: "",
    state: "",
    pincode: "",
    phone: "",
    address_id: "",
    is_main: false,
    status: true,
    updated_by: 1,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  // Single effect to load and populate data
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        // Fetch branches
        await getBranches();
        setLoading(false);
      } catch (error) {
        console.error("Error loading branches:", error);
        setLoading(false);
      }
    };

    loadData();
  }, []);

  // Populate form when branches are available
  useEffect(() => {
    if (branches.length > 0 && id) {
      const branchId = parseInt(id);
      const foundBranch = branches.find(
        (b) => parseInt(b.id as any) === branchId,
      );
      if (foundBranch) {
        setFormData({
          id: foundBranch.id || "",
          name: foundBranch.name || "",
          code: foundBranch.code || "",
          location: foundBranch.location || "",
          city: foundBranch.city || "",
          state: foundBranch.state || "",
          pincode: foundBranch.pincode || "",
          phone: foundBranch.phone || "",
          address_id: foundBranch.address_id || "",
          is_main: foundBranch.is_main || false,
          status: foundBranch.status !== false,
          updated_by: 1,
        });
      }
    }
  }, [branches, id]);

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

    // Clear error for this field when user starts typing
    if (errors[name]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
  };

  const handleSubmit = async () => {
    try {
      // Validate using Zod
      const validatedData = branchSchema.parse(formData);

      const payload = {
        name: validatedData.name,
        city:
          validatedData.city && validatedData.city !== ""
            ? validatedData.city
            : null,
        state:
          validatedData.state && validatedData.state !== ""
            ? validatedData.state
            : null,
        pincode:
          validatedData.pincode && validatedData.pincode !== ""
            ? validatedData.pincode
            : null,
        phone:
          validatedData.phone && validatedData.phone !== ""
            ? validatedData.phone
            : null,
        address_id:
          validatedData.address_id && validatedData.address_id !== ""
            ? validatedData.address_id
            : null,
        is_main: validatedData.is_main,
        status: validatedData.status,
        updated_by: 1,
      };

      const response = await updateBranch(formData.id, payload);
      handleSuccessResponse("Branch", "updated", response);
      navigate("/management/branches");
    } catch (error) {
      if (error instanceof ZodError) {
        // Extract validation errors and set in state
        const newErrors: Record<string, string> = {};
        error.issues.forEach((err: any) => {
          const path = err.path.join(".");
          newErrors[path] = err.message;
        });
        setErrors(newErrors);
      } else {
        console.log(error);
        handleErrorResponse("Branch", "update", error);
      }
    }
  };

  const handleCancel = () => {
    navigate("/management/branches");
  };

  return (
    <>
      <PageBreadcrumb
        name="Edit Branch"
        title="Edit Branch"
        breadCrumbItems={["Branch", "Edit Branch"]}
      />

      <div className="grid lg:grid-cols-4 gap-6">
        {/* LEFT SIDE */}
        <div className="col-span-1 flex flex-col gap-6">
          <div className="card p-6">
            <div className="flex justify-between items-center mb-4">
              <h4 className="card-title">Branch Image</h4>

              <div className="inline-flex items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-700 w-9 h-9">
                <i className="mgc_add_line"></i>
              </div>
            </div>

            <FileUploader icon="mgc_pic_2_line text-8xl text-gray-700" />
          </div>
        </div>

        {/* RIGHT SIDE */}
        <div className="lg:col-span-3 space-y-6">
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
                    error={errors[field.key]}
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
              {loading ? "Loading..." : "Save"}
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

export default BranchEdit;
