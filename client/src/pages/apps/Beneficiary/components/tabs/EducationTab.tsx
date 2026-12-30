import React, { useState, useEffect } from "react";
import { EducationDetails, EducationTabProps } from "@/interface/beneficiaryInterface";
import {
  dropdownService,
  DropdownOption,
} from "../../services/dropdownService";
import {
  getFirstValidationMessage,
  validateEducationForm,
} from "../../validation";
import { showWarningAlert, showSuccessAlert } from "@/utils/swalAlert";

const EducationTab: React.FC<EducationTabProps> = ({
  items,
  onAddEducation,
  onUpdateEducation,
  onDeleteEducation,
}) => {
  const [formData, setFormData] = useState<EducationDetails>({
    education_status: null,
    current_class_grade: "",
    school_institution_name: "",
    school_type: null,
    occupation_status: null,
    occupation_work_type: null,
    distance_from_home_km: null,
    scholarship_received: false,
    scholarship_amount: null,
  });
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [educationStatuses, setEducationStatuses] = useState<DropdownOption[]>(
    [],
  );
  const [schoolTypes, setSchoolTypes] = useState<DropdownOption[]>([]);
  const [occupationStatuses, setOccupationStatuses] = useState<
    DropdownOption[]
  >([]);
  const [occupationTypes, setOccupationTypes] = useState<DropdownOption[]>([]);
  const [skillTrainings, setSkillTrainings] = useState<DropdownOption[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    loadDropdowns();
  }, []);

  const loadDropdowns = async () => {
    try {
      const [
        educationList,
        schoolList,
        occupationStatusList,
        occupationTypeList,
      ] = await Promise.all([
        dropdownService.getDropdownsByCategory("Education Status"),
        dropdownService.getDropdownsByCategory("School Type"),
        dropdownService.getDropdownsByCategory("Occupation Status"),
        dropdownService.getDropdownsByCategory("Occupation Type"),
      ]);

      setEducationStatuses(educationList);
      setSchoolTypes(schoolList);
      setOccupationStatuses(occupationStatusList);
      setOccupationTypes(occupationTypeList.length ? occupationTypeList : []);

      if (!occupationTypeList.length) {
        const fallbackOccupationTypes =
          await dropdownService.getDropdownsByCategory("Occupation Work Type");
        setOccupationTypes(fallbackOccupationTypes);
      }
    } catch (error) {
      console.error("Error loading education dropdowns:", error);
    }
  };

  const resetForm = () => {
    setFormData({
      education_status: null,
      current_class_grade: "",
      school_institution_name: "",
      school_type: null,
      occupation_status: null,
      occupation_work_type: null,
      distance_from_home_km: null,
      scholarship_received: false,
      scholarship_amount: null,
    });
    setEditingIndex(null);
    setErrors({});
  };

  const handleAddOrUpdate = () => {
    const selectedStatus = educationStatuses.find(
      (status) => Number(status.id) === Number(formData.education_status)
    );
    const isCurrentlyStudying = selectedStatus?.label === "Currently Studying";

    const validation = validateEducationForm(formData, isCurrentlyStudying);
    if (!validation.isValid) {
      setErrors(validation.errors);
      showWarningAlert(
        "Validation Required",
        getFirstValidationMessage(validation.errors),
      );
      return;
    }

    if (editingIndex !== null) {
      onUpdateEducation(editingIndex, formData);
      showSuccessAlert("Success", "Education record updated successfully");
    } else {
      onAddEducation(formData);
      showSuccessAlert("Success", "Education record added successfully");
    }
    resetForm();
  };

  const handleEdit = (index: number) => {
    const item = items[index];
    setFormData({
      ...item,
      current_class_grade: item.current_class_grade || "",
      school_institution_name: item.school_institution_name || "",
      distance_from_home_km: item.distance_from_home_km ?? null,
      scholarship_received: item.scholarship_received || false,
      scholarship_amount: item.scholarship_amount ?? null,
    });
    setEditingIndex(index);
    setErrors({});
  };

  const selectedStatus = educationStatuses.find(
    (status) => Number(status.id) === Number(formData.education_status)
  );
  const isCurrentlyStudying = selectedStatus?.label === "Currently Studying";

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
        <h3 className="font-semibold mb-4">
          {editingIndex !== null
            ? "Edit Education Detail"
            : "Add Education Detail"}
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium mb-1">
              Education Status <span className="text-red-500 ms-1">*</span>
            </label>
            <select
              className={`form-input w-full ${errors.education_status ? "border-red-500" : ""}`}
              value={formData.education_status || ""}
              onChange={(e) => {
                setFormData({ ...formData, education_status: Number(e.target.value) || null });
                if (e.target.value) setErrors(prev => ({ ...prev, education_status: "" }));
              }}
            >
              <option value="">Select Education Status</option>
              {educationStatuses.map((status) => (
                <option key={status.id} value={status.id}>
                  {status.label}
                </option>
              ))}
            </select>
            {errors.education_status && (
              <p className="text-red-500 text-sm mt-1">{errors.education_status}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              School Type
            </label>
            <select
              className="form-input w-full"
              value={formData.school_type || ""}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  school_type: Number(e.target.value) || null,
                })
              }
            >
              <option value="">Select School Type</option>
              {schoolTypes.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              School Name {isCurrentlyStudying && <span className="text-red-500 ms-1">*</span>}
            </label>
            <input
              type="text"
              className={`form-input w-full ${errors.school_institution_name ? "border-red-500" : ""}`}
              value={formData.school_institution_name || ""}
              onChange={(e) => {
                setFormData({ ...formData, school_institution_name: e.target.value });
                if (e.target.value) setErrors(prev => ({ ...prev, school_institution_name: "" }));
              }}
              placeholder="Enter school/institution name"
            />
            {errors.school_institution_name && (
              <p className="text-red-500 text-sm mt-1">{errors.school_institution_name}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Current Class/Grade {isCurrentlyStudying && <span className="text-red-500 ms-1">*</span>}
            </label>
            <input
              type="text"
              className={`form-input w-full ${errors.current_class_grade ? "border-red-500" : ""}`}
              value={formData.current_class_grade || ""}
              onChange={(e) => {
                setFormData({ ...formData, current_class_grade: e.target.value });
                if (e.target.value) setErrors(prev => ({ ...prev, current_class_grade: "" }));
              }}
              placeholder="e.g. 5th Standard, Grade A"
            />
            {errors.current_class_grade && (
              <p className="text-red-500 text-sm mt-1">{errors.current_class_grade}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Distance from Home (km)
            </label>
            <input
              type="number"
              step="0.1"
              className={`form-input w-full ${errors.distance_from_home_km ? "border-red-500" : ""}`}
              value={formData.distance_from_home_km === null || formData.distance_from_home_km === undefined ? "" : formData.distance_from_home_km}
              onChange={(e) => {
                const val = e.target.value;
                setFormData({ ...formData, distance_from_home_km: val === "" ? null : Number(val) });
                if (val) setErrors(prev => ({ ...prev, distance_from_home_km: "" }));
              }}
              placeholder="Distance in km"
            />
            {errors.distance_from_home_km && (
              <p className="text-red-500 text-sm mt-1">{errors.distance_from_home_km}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Scholarship Received
            </label>
            <select
              className="form-input w-full"
              value={formData.scholarship_received ? "true" : "false"}
              onChange={(e) => {
                const isReceived = e.target.value === "true";
                setFormData({
                  ...formData,
                  scholarship_received: isReceived,
                  scholarship_amount: isReceived ? formData.scholarship_amount : null,
                });
              }}
            >
              <option value="false">No</option>
              <option value="true">Yes</option>
            </select>
          </div>

          {formData.scholarship_received && (
            <div>
              <label className="block text-sm font-medium mb-1">
                Scholarship Amount <span className="text-red-500 ms-1">*</span>
              </label>
              <input
                type="number"
                className={`form-input w-full ${errors.scholarship_amount ? "border-red-500" : ""}`}
                value={formData.scholarship_amount === null || formData.scholarship_amount === undefined ? "" : formData.scholarship_amount}
                onChange={(e) => {
                  const val = e.target.value;
                  setFormData({ ...formData, scholarship_amount: val === "" ? null : Number(val) });
                  if (val) setErrors(prev => ({ ...prev, scholarship_amount: "" }));
                }}
                placeholder="Enter amount"
              />
              {errors.scholarship_amount && (
                <p className="text-red-500 text-sm mt-1">{errors.scholarship_amount}</p>
              )}
            </div>
          )}

          {/* <div>
            <label className="block text-sm font-medium mb-1">
              Occupation Status
            </label>
            <select
              className="form-input w-full"
              value={formData.occupation_status || ""}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  occupation_status: Number(e.target.value) || null,
                })
              }
            >
              <option value="">Select Occupation Status</option>
              {occupationStatuses.map((status) => (
                <option key={status.id} value={status.id}>
                  {status.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Occupation Type
            </label>
            <select
              className="form-input w-full"
              value={formData.occupation_work_type || ""}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  occupation_work_type: Number(e.target.value) || null,
                })
              }
            >
              <option value="">Select Occupation Type</option>
              {occupationTypes.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.label}
                </option>
              ))}
            </select>
          </div> */}
        </div>

        <div className="flex gap-3">
          <button
            onClick={handleAddOrUpdate}
            className="btn bg-blue-600 text-white"
          >
            <i className="mgc_add_line me-2"></i>
            {editingIndex !== null ? "Update Education" : "Add Education"}
          </button>
          {editingIndex !== null && (
            <button onClick={resetForm} className="btn bg-gray-400 text-white">
              Cancel
            </button>
          )}
        </div>
      </div>

      <div>
        <h3 className="font-semibold mb-4">
          Education Records ({items.length})
        </h3>
        {items.length === 0 ? (
          <p className="text-gray-500 text-center py-4">
            No education records added yet
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full table-auto">
              <thead className="bg-transparent border-b border-gray-200 dark:border-gray-700">
                <tr>
                  <th className="p-3 text-left">Education Status</th>
                  <th className="p-3 text-left">School Name</th>
                  <th className="p-3 text-left">School Type</th>
                  <th className="p-3 text-left">Class/Grade</th>
                  <th className="p-3 text-left">Dist. (km)</th>
                  <th className="p-3 text-left">Scholarship</th>
                  {/* <th className="p-3 text-left">Occupation Status</th>
                  <th className="p-3 text-left">Occupation Type</th> */}
                  <th className="p-3 text-center">Action</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, index) => (
                  <tr key={index} className="border-b">
                    <td className="p-3">
                      {educationStatuses.find(
                        (status) =>
                          String(status.id) === String(item.education_status),
                      )?.label || (item.education_status != null ? String(item.education_status) : "-")}
                    </td>
                    <td className="p-3">
                      {item.school_institution_name || "-"}
                    </td>
                    <td className="p-3">
                      {schoolTypes.find(
                        (type) => String(type.id) === String(item.school_type),
                      )?.label || (item.school_type != null ? String(item.school_type) : "-")}
                    </td>
                    <td className="p-3">
                      {item.current_class_grade || "-"}
                    </td>
                    <td className="p-3">
                      {item.distance_from_home_km !== null && item.distance_from_home_km !== undefined ? `${item.distance_from_home_km} km` : "-"}
                    </td>
                    <td className="p-3">
                      {item.scholarship_received ? `Yes (${item.scholarship_amount || 0})` : "No"}
                    </td>
                    {/* <td className="p-3">
                      {occupationStatuses.find(
                        (status) =>
                          String(status.id) === String(item.occupation_status),
                      )?.label || (item.occupation_status != null ? String(item.occupation_status) : "-")}
                    </td>
                    <td className="p-3">
                      {occupationTypes.find(
                        (type) =>
                          String(type.id) === String(item.occupation_work_type),
                      )?.label || (item.occupation_work_type != null ? String(item.occupation_work_type) : "-")}
                    </td> */}
                    <td className="p-3 text-center">
                      <button
                        onClick={() => handleEdit(index)}
                        className="text-blue-500 hover:text-blue-700 me-3"
                        title="Edit"
                      >
                        <i className="mgc_edit_line"></i>
                      </button>
                      <button
                        onClick={() => onDeleteEducation(index)}
                        className="text-red-500 hover:text-red-700"
                        title="Delete"
                      >
                        <i className="mgc_delete_line"></i>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default EducationTab;
