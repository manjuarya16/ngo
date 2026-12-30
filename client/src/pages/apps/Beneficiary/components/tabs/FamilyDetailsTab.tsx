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
import { showWarningAlert, showConfirmDialog, showSuccessAlert } from "@/utils/swalAlert";

const FamilyDetailsTab: React.FC<FamilyDetailsTabProps & { entityType?: string }> = ({
  members,
  onAddMember,
  onUpdateMember,
  onDeleteMember,
  entityType = "Person",
}) => {
  const isOrg = entityType === "Organization";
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
  const [errors, setErrors] = useState<Record<string, string>>({});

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

  const resetForm = () => {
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
    setErrors({});
  };

  const handleAddOrUpdate = () => {
    const validation = validateFamilyMemberForm(formData, isOrg);
    if (!validation.isValid) {
      setErrors(validation.errors);
      showWarningAlert(
        "Validation Required",
        getFirstValidationMessage(validation.errors),
      );
      return;
    }

    if (!isOrg) {
      const selectedRelationId = Number(formData.relation || formData.relation_type);
      const relationExists = members.some((m, idx) => {
        if (editingIndex !== null && idx === editingIndex) return false;
        const r = Number(m.relation || m.relation_type);
        return r === selectedRelationId;
      });

      if (relationExists) {
        const relOption = relations.find((r) => Number(r.id) === selectedRelationId);
        const relLabel = relOption ? relOption.label : "selected relation";
        showWarningAlert(
          "Validation Required",
          `A member with relation "${relLabel}" already exists. You can only insert one single entry for every relation type.`,
        );
        return;
      }
    }

    const member: FamilyMember = {
      ...formData,
      member_name: formData.member_name || formData.name,
      relation: formData.relation || formData.relation_type,
    };

    if (editingIndex !== null) {
      onUpdateMember(editingIndex, member);
      showSuccessAlert("Success!", isOrg ? "Key personnel updated successfully" : "Family member updated successfully");
    } else {
      onAddMember(member);
      showSuccessAlert("Success!", isOrg ? "Key personnel added successfully" : "Family member added successfully");
    }

    resetForm();
  };

  const handleEdit = (index: number) => {
    setFormData(members[index]);
    setEditingIndex(index);
    setErrors({});
  };

  const handleDeleteClick = async (index: number) => {
    const title = isOrg ? "Delete Key Personnel" : "Delete Family Member";
    const text = isOrg
      ? "Are you sure you want to delete this key personnel?"
      : "Are you sure you want to delete this family member?";
    const result = await showConfirmDialog(title, text);
    if (result.isConfirmed) {
      onDeleteMember(index);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
        <h3 className="font-semibold mb-4">
          {editingIndex !== null
            ? isOrg
              ? "Edit Key Personnel"
              : "Edit Family Member"
            : isOrg
            ? "Add Key Personnel"
            : "Add Family Member"}
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium mb-1">
              {isOrg ? "Designation / Role" : "Relation Type"}{" "}
              <span className="text-red-500 ms-1">*</span>
            </label>
            <select
              className={`form-input w-full ${errors.relation_type ? "border-red-500" : ""}`}
              value={formData.relation || formData.relation_type || ""}
              onChange={(e) => {
                setFormData({
                  ...formData,
                  relation: Number(e.target.value) || null,
                  relation_type: Number(e.target.value) || null,
                });
                setErrors((prev) => ({ ...prev, relation_type: "", relation: "" }));
              }}
            >
              <option value="">
                {isOrg ? "Select Designation" : "Select Relation"}
              </option>
              {relations
                .filter((rel) => {
                  const orgRoles = ["Employee", "Head / Director", "Trustee", "Authorized Signatory"];
                  const isOrgRole = orgRoles.includes(rel.label);
                  return isOrg ? isOrgRole : !isOrgRole;
                })
                .map((rel) => (
                  <option key={rel.id} value={rel.id}>
                    {rel.label}
                  </option>
                ))}
            </select>
            {errors.relation_type && (
              <p className="text-red-500 text-sm mt-1">{errors.relation_type}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Name <span className="text-red-500 ms-1">*</span></label>
            <input
              type="text"
              className={`form-input w-full ${errors.member_name ? "border-red-500" : ""}`}
              placeholder={isOrg ? "Personnel name" : "Family member name"}
              value={formData.member_name || formData.name || ""}
              onChange={(e) => {
                setFormData({
                  ...formData,
                  member_name: e.target.value,
                  name: e.target.value,
                });
                setErrors((prev) => ({ ...prev, member_name: "", name: "" }));
              }}
            />
            {errors.member_name && (
              <p className="text-red-500 text-sm mt-1">{errors.member_name}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Age</label>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              className={`form-input w-full ${errors.age ? "border-red-500" : ""}`}
              placeholder="Age"
              value={formData.age === undefined || formData.age === null ? "" : formData.age}
              onChange={(e) => {
                const cleanVal = e.target.value.replace(/\D/g, "");
                const val = cleanVal === "" ? undefined : Number(cleanVal);
                setFormData({
                  ...formData,
                  age: val !== undefined ? Math.min(120, val) : undefined,
                });
                setErrors((prev) => ({ ...prev, age: "" }));
              }}
            />
            {errors.age && (
              <p className="text-red-500 text-sm mt-1">{errors.age}</p>
            )}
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
              {genders.map((gender) => (
                <option key={gender.id} value={gender.id}>
                  {gender.label}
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
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={10}
              className={`form-input w-full ${errors.mobile ? "border-red-500" : ""}`}
              placeholder="Mobile number"
              value={formData.mobile || ""}
              onChange={(e) => {
                const digits = e.target.value.replace(/\D/g, "").slice(0, 10);
                setFormData({ ...formData, mobile: digits });
                if (!digits || /^[6-9]\d{9}$/.test(digits))
                  setErrors((prev) => ({ ...prev, mobile: "" }));
              }}
              onBlur={(e) => {
                const val = e.target.value;
                if (val && !/^[6-9]\d{9}$/.test(val))
                  setErrors((prev) => ({ ...prev, mobile: "Mobile number must be a 10-digit Indian mobile number" }));
              }}
            />
            {errors.mobile && (
              <p className="text-red-500 text-sm mt-1">{errors.mobile}</p>
            )}
          </div>
        </div>

        <div className="flex gap-3">
          <button
            onClick={handleAddOrUpdate}
            className="btn bg-blue-600 text-white"
          >
            <i className="mgc_add_line me-2"></i>
            {editingIndex !== null
              ? isOrg
                ? "Update Personnel"
                : "Update Member"
              : isOrg
              ? "Add Personnel"
              : "Add Member"}
          </button>
          {editingIndex !== null && (
            <button onClick={resetForm} className="btn bg-gray-400 text-white">
              <i className="mgc_close_line me-2"></i>
              Cancel
            </button>
          )}
        </div>
      </div>

      <div>
        <h3 className="font-semibold mb-4">
          {isOrg ? "Key Personnel" : "Family Members"} ({members.length})
        </h3>

        {members.length === 0 ? (
          <p className="text-gray-500 text-center py-4">
            {isOrg ? "No key personnel added yet" : "No family members added yet"}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full table-auto">
              <thead className="bg-transparent border-b border-gray-200 dark:border-gray-700">
                <tr>
                  <th className="p-3 text-left">
                    {isOrg ? "Designation" : "Relation"}
                  </th>
                  <th className="p-3 text-left">Name</th>
                  <th className="p-3 text-left">Age</th>
                  <th className="p-3 text-left">Gender</th>
                  <th className="p-3 text-left">Occupation</th>
                  <th className="p-3 text-left">Mobile</th>
                  <th className="p-3 text-center">Action</th>
                </tr>
              </thead>
              <tbody>
                {members.map((member, index) => (
                  <tr key={index} className="border-b">
                    <td className="p-3">
                      {relations.find(
                        (r) =>
                          String(r.id) ===
                          String(member.relation || member.relation_type),
                      )?.label || "-"}
                    </td>
                    <td className="p-3">{member.member_name || member.name || "-"}</td>
                    <td className="p-3">{member.age || "-"}</td>
                    <td className="p-3">
                      {genders.find(
                        (g) => String(g.id) === String(member.gender),
                      )?.label || "-"}
                    </td>
                    <td className="p-3">{member.occupation || "-"}</td>
                    <td className="p-3">{member.mobile || "-"}</td>
                    <td className="p-3 text-center">
                      <button
                        onClick={() => handleEdit(index)}
                        className="text-blue-500 hover:text-blue-700 me-3"
                        title="Edit"
                      >
                        <i className="mgc_edit_line"></i>
                      </button>
                      <button
                        onClick={() => handleDeleteClick(index)}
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

export default FamilyDetailsTab;
