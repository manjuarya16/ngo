import {
  BeneficiaryData,
  PersonalInfo,
  FamilyMember,
  Document,
  EducationDetails,
  BankDetail,
  ProgramEnrollment,
} from "@/interface/beneficiaryInterface";
import { useState } from "react";

export const useBeneficiary = () => {
  const [beneficiaryData, setBeneficiaryData] = useState<BeneficiaryData>({
    personalInfo: {
      first_name: "",
      last_name: "",
      gender: null,
      marital_status: null,
      religion: null,
      caste_category: null,
      mother_tongue: null,
      nationality: null,
      blood_group: null,
      vulnerability_type: null,
      mobile_no: "",
      email: "",
      village: "",
      taluka: "",
      state_id: null,
      city_id: null,
      address_line1: "",
      address_line2: "",
      pincode: "",
      languages_known: "",
      id_type: null,
      id_number: "",
      // removed UI fields (kept off state)
    },
    familyMembers: [],
    documents: [],
    educationDetails: [],
    programEnrollments: [],
    bankDetails: [],
  });

  const [currentTab, setCurrentTab] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const updatePersonalInfo = (data: Partial<PersonalInfo>) => {
    setBeneficiaryData((prev) => ({
      ...prev,
      personalInfo: { ...prev.personalInfo, ...data },
    }));
  };

  // Family Members
  const addFamilyMember = (member: FamilyMember) => {
    setBeneficiaryData((prev) => ({
      ...prev,
      familyMembers: [...prev.familyMembers, member],
    }));
  };

  const updateFamilyMember = (index: number, member: FamilyMember) => {
    setBeneficiaryData((prev) => ({
      ...prev,
      familyMembers: prev.familyMembers.map((m, i) =>
        i === index ? { ...m, ...member } : m,
      ),
    }));
  };

  const deleteFamilyMember = (index: number) => {
    setBeneficiaryData((prev) => ({
      ...prev,
      familyMembers: prev.familyMembers.filter((_, i) => i !== index),
    }));
  };

  // Documents
  const addDocument = (doc: Document) => {
    setBeneficiaryData((prev) => ({
      ...prev,
      documents: [...prev.documents, doc],
    }));
  };

  const updateDocument = (index: number, doc: Document) => {
    setBeneficiaryData((prev) => ({
      ...prev,
      documents: prev.documents.map((d, i) =>
        i === index ? { ...d, ...doc } : d,
      ),
    }));
  };

  const deleteDocument = (index: number) => {
    setBeneficiaryData((prev) => ({
      ...prev,
      documents: prev.documents.filter((_, i) => i !== index),
    }));
  };

  // Education Details (multiple)
  const addEducationDetails = (data: EducationDetails) => {
    setBeneficiaryData((prev) => ({
      ...prev,
      educationDetails: [...prev.educationDetails, data],
    }));
  };

  const updateEducationDetails = (
    index: number,
    data: Partial<EducationDetails>,
  ) => {
    setBeneficiaryData((prev) => ({
      ...prev,
      educationDetails: prev.educationDetails.map((e, i) =>
        i === index ? { ...e, ...data } : e,
      ),
    }));
  };

  const deleteEducationDetails = (index: number) => {
    setBeneficiaryData((prev) => ({
      ...prev,
      educationDetails: prev.educationDetails.filter((_, i) => i !== index),
    }));
  };

  // Program Enrollments (multiple)
  const addProgramEnrollment = (data: ProgramEnrollment) => {
    setBeneficiaryData((prev) => ({
      ...prev,
      programEnrollments: [...(prev.programEnrollments || []), data],
    }));
  };

  const updateProgramEnrollment = (
    index: number,
    data: Partial<ProgramEnrollment>,
  ) => {
    setBeneficiaryData((prev) => ({
      ...prev,
      programEnrollments: (prev.programEnrollments || []).map(
        (e: ProgramEnrollment, i: number) =>
          i === index ? { ...e, ...data } : e,
      ),
    }));
  };

  const deleteProgramEnrollment = (index: number) => {
    setBeneficiaryData((prev) => ({
      ...prev,
      programEnrollments: (prev.programEnrollments || []).filter(
        (_: ProgramEnrollment, i: number) => i !== index,
      ),
    }));
  };

  // Bank Details (multiple)
  const addBankDetails = (data: BankDetail) => {
    setBeneficiaryData((prev) => ({
      ...prev,
      bankDetails: [...prev.bankDetails, data],
    }));
  };

  const updateBankDetails = (index: number, data: Partial<BankDetail>) => {
    setBeneficiaryData((prev) => ({
      ...prev,
      bankDetails: prev.bankDetails.map((b, i) =>
        i === index ? { ...b, ...data } : b,
      ),
    }));
  };

  const deleteBankDetails = (index: number) => {
    setBeneficiaryData((prev) => ({
      ...prev,
      bankDetails: prev.bankDetails.filter((_, i) => i !== index),
    }));
  };

  const clearError = (field: string) => {
    setErrors((prev) => ({ ...prev, [field]: "" }));
  };

  return {
    beneficiaryData,
    setBeneficiaryData,
    currentTab,
    setCurrentTab,
    errors,
    setErrors,
    clearError,
    updatePersonalInfo,
    addFamilyMember,
    updateFamilyMember,
    deleteFamilyMember,
    addDocument,
    updateDocument,
    deleteDocument,
    addEducationDetails,
    updateEducationDetails,
    deleteEducationDetails,
    addProgramEnrollment,
    updateProgramEnrollment,
    deleteProgramEnrollment,
    addBankDetails,
    updateBankDetails,
    deleteBankDetails,
  };
};
