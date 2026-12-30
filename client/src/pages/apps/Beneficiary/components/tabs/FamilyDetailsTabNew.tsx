import React, { useState, useEffect } from "react";
import { FamilyMember, FamilyDetailsTabProps } from "@/interface/beneficiaryInterface";
import {
  dropdownService,
  DropdownOption,
} from "../../services/dropdownService";
import {
  getFirstValidationMessage,
  validateFamilyMemberForm,
} from "../../validation";
import { showWarningAlert, showSuccessAlert } from "@/utils/swalAlert";

const FamilyDetailsTab: React.FC<FamilyDetailsTabProps> = ({
  members,
  onAddMember,
  onUpdateMember,
  onDeleteMember,
}) => {
  const [formData, setFormData] = useState<FamilyMember>({
    member_name: "",
    name: "",
    relation: null,
    relation_type: null,
    age: undefined,
    occupation: "",
    mobile: "",
    gender: null,
    income: null,
    education: null,
    health_condition: "",
    is_dependent: false,
    dependent_status: "",
  });
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [relations, setRelations] = useState<DropdownOption[]>([]);
  const [genders, setGenders] = useState<DropdownOption[]>([]);

  useEffect(() => {
    loadDropdowns();
  }, []);

  const loadDropdowns = async () => {
    try {
      const [relationsList, gendersList] = await Promise.all([
        dropdownService.getDropdownsByCategory("Relation Type"),
        dropdownService.getDropdownsByCategory("Gender"),
      ]);
      setRelations(relationsList);
      setGenders(gendersList);
    } catch (error) {
      console.error("Error loading dropdowns:", error);
    }
  };

  const handleAddOrUpdate = () => {
    const validation = validateFamilyMemberForm(formData);
    if (!validation.isValid) {
      showWarningAlert(
        "Validation Required",
        getFirstValidationMessage(validation.errors),
      );
      return;
    }

    const member: FamilyMember = {
      ...formData,
      member_name: formData.member_name || formData.name,
      relation: formData.relation || formData.relation_type,
    };

    if (editingIndex !== null) {
      onUpdateMember(editingIndex, member);
      setEditingIndex(null);
      showSuccessAlert("Success!", "Family member updated successfully");
    } else {
      onAddMember(member);
      showSuccessAlert("Success!", "Family member added successfully");
    }

    // Reset form
    setFormData({
      member_name: "",
      name: "",
      relation: null,
      relation_type: null,
      age: undefined,
      occupation: "",
      mobile: "",
      gender: null,
      income: null,
      education: null,
      health_condition: "",
      is_dependent: false,
      dependent_status: "",
    });
  };

  const handleEdit = (index: number) => {
    setFormData(members[index]);
    setEditingIndex(index);
  };

  const handleCancel = () => {
    setFormData({
      member_name: "",
      name: "",
      relation: null,
      relation_type: null,
      age: undefined,
      occupation: "",
      mobile: "",
      gender: null,
      income: null,
      education: null,
      health_condition: "",
      is_dependent: false,
      dependent_status: "",
    });
    setEditingIndex(null);
  };

  return (
    <div className="space-y-6">
      {/* Add/Edit Form */}
      <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
        <h3 className="font-semibold mb-4">
          {editingIndex !== null ? "Edit Family Member" : "Add Family Member"}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium mb-1">
              Relation Type *
            </label>
            <select
              className="form-input w-full"
              value={formData.relation || formData.relation_type || ""}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  relation: Number(e.target.value) || null,
                  relation_type: Number(e.target.value) || null,
                })
              }
            >
              <option value="">Select Relation</option>
              {relations.map((rel) => (
                <option key={rel.id} value={rel.id}>
                  {rel.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Name *</label>
            <input
              type="text"
              className="form-input w-full"
              placeholder="Family member name"
              value={formData.member_name || formData.name || ""}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  member_name: e.target.value,
                  name: e.target.value,
                })
              }
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Age</label>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              className="form-input w-full"
              placeholder="Age"
              value={formData.age === undefined || formData.age === null ? "" : formData.age}
              onChange={(e) => {
                const cleanVal = e.target.value.replace(/\D/g, "");
                const val = cleanVal === "" ? undefined : Number(cleanVal);
                setFormData({
                  ...formData,
                  age: val !== undefined ? Math.min(120, val) : undefined,
                });
              }}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium mb-1">Gender</label>
            <select
              className="form-input w-full"
              value={formData.gender || ""}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  gender: Number(e.target.value) || null,
                })
              }
            >
              <option value="">Select Gender</option>
              {genders.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Occupation</label>
            <input
              type="text"
              className="form-input w-full"
              placeholder="Occupation"
              value={formData.occupation || ""}
              onChange={(e) =>
                setFormData({ ...formData, occupation: e.target.value })
              }
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Mobile</label>
            <input
              type="text"
              className="form-input w-full"
              placeholder="Mobile number"
              value={formData.mobile || ""}
              onChange={(e) =>
                setFormData({ ...formData, mobile: e.target.value })
              }
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium mb-1">Income</label>
            <input
              type="number"
              className="form-input w-full"
              placeholder="Monthly income"
              value={formData.income || ""}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  income: Number(e.target.value) || null,
                })
              }
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Education</label>
            <input
              type="text"
              className="form-input w-full"
              placeholder="Education level"
              value={formData.education || ""}
              onChange={(e) =>
                setFormData({ ...formData, education: e.target.value as any })
              }
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Health Condition
            </label>
            <input
              type="text"
              className="form-input w-full"
              placeholder="Any health issues"
              value={formData.health_condition || ""}
              onChange={(e) =>
                setFormData({ ...formData, health_condition: e.target.value })
              }
            />
          </div>
        </div>

        <div className="flex gap-3">
          <button
            onClick={handleAddOrUpdate}
            className="btn bg-blue-600 text-white"
          >
            <i className="mgc_add_line me-2"></i>
            {editingIndex !== null ? "Update Member" : "Add Member"}
          </button>
          {editingIndex !== null && (
            <button
              onClick={handleCancel}
              className="btn bg-gray-400 text-white"
            >
              <i className="mgc_close_line me-2"></i>
              Cancel
            </button>
          )}
        </div>
      </div>

      {/* List of Members */}
      <div>
        <h3 className="font-semibold mb-4">
          Family Members ({members.length})
        </h3>
        {members.length === 0 ? (
          <p className="text-gray-500 text-center py-4">
            No family members added yet
          </p>
        ) : (
          <div className="space-y-3">
            {members.map((member, index) => (
              <div
                key={index}
                className="bg-white border border-slate-200 rounded p-4 flex items-start justify-between"
              >
                <div className="flex-1">
                  <div className="font-medium">
                    {member.member_name || member.name}
                  </div>
                  <div className="text-sm text-gray-600">
                    Relation:{" "}
                    {relations.find(
                      (r) =>
                        String(r.id) ===
                        String(member.relation || member.relation_type),
                    )?.label || "N/A"}
                  </div>
                  {member.age && (
                    <div className="text-sm text-gray-600">
                      Age: {member.age}
                    </div>
                  )}
                  {member.mobile && (
                    <div className="text-sm text-gray-600">
                      Mobile: {member.mobile}
                    </div>
                  )}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleEdit(index)}
                    className="btn btn-sm bg-blue-100 text-blue-600"
                    title="Edit"
                  >
                    <i className="mgc_edit_line"></i>
                  </button>
                  <button
                    onClick={() => onDeleteMember(index)}
                    className="btn btn-sm bg-red-100 text-red-600"
                    title="Delete"
                  >
                    <i className="mgc_delete_line"></i>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default FamilyDetailsTab;
