import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { PageBreadcrumb } from "@/components";
import { useProjectManagementStore } from "@/store/projectManagementStore";
import { useBeneficiary } from "./components/hooks/useBeneficiary";
import type {
  FamilyMember,
  Document,
  EducationDetails,
  BankDetail,
} from "@/interface/beneficiaryInterface";
import { beneficiaryService } from "@/store/beneficiaryStore";
import PersonalInfoTab from "./components/tabs/PersonalInfoTab";
import FamilyDetailsTab from "./components/tabs/FamilyDetailsTab";
import { dropdownService } from "./services/dropdownService";
import DocumentTab from "./components/tabs/DocumentTab";
import EducationTab from "./components/tabs/EducationTab";
import BankDetailsTab from "./components/tabs/BankDetailsTab";
import ProgramEnrollmentTab from "./components/tabs/ProgramEnrollmentTab";
import {
  getFirstValidationMessage,
  validatePersonalInfoForm,
} from "./validation";
import {
  handleErrorResponse,
  handleSuccessResponse,
  showErrorAlert,
} from "@/utils/swalAlert";

const BeneficiaryCreate = () => {
  const navigate = useNavigate();
  const { id: beneficiaryId } = useParams();
  const {
    beneficiaryData,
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
    addBankDetails,
    updateBankDetails,
    deleteBankDetails,
    addProgramEnrollment,
    updateProgramEnrollment,
    deleteProgramEnrollment,
  } = useBeneficiary();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSavingTab, setIsSavingTab] = useState(false);
  const [isLoading, setIsLoading] = useState(!!beneficiaryId);
  const [beneficiaryIdForDetails, setBeneficiaryIdForDetails] = useState<
    number | null
  >(null);
  const [savedTabs, setSavedTabs] = useState<Set<number>>(new Set());
  const [entityTypes, setEntityTypes] = useState<any[]>([]);
  const { dropdowns, fetchAllDropdowns, projects, getAllProjects } =
    useProjectManagementStore();

  useEffect(() => {
    const loadEntityTypes = async () => {
      try {
        const types =
          await dropdownService.getDropdownsByCategory("Entity Type");
        setEntityTypes(types);
      } catch (err) {
        console.error("Error loading entity types in BeneficiaryCreate:", err);
      }
    };

    loadEntityTypes();
    fetchAllDropdowns().catch((err) => {
      console.error(
        "Error loading project dropdowns in BeneficiaryCreate:",
        err,
      );
    });
    getAllProjects().catch((err) => {
      console.error("Error loading project list in BeneficiaryCreate:", err);
    });
  }, [fetchAllDropdowns, getAllProjects]);

  const isOrg =
    entityTypes.find(
      (opt) =>
        String(opt.id) === String(beneficiaryData.personalInfo.entity_type),
    )?.label === "Organization" ||
    String(beneficiaryData.personalInfo.entity_type) === "266";

  console.log(
    "BeneficiaryCreate rendering: entity_type =",
    beneficiaryData.personalInfo.entity_type,
    "isOrg =",
    isOrg,
    "entityTypes =",
    entityTypes,
  );

  const handleUpdateFamilyMember = (index: number, member: FamilyMember) => {
    updateFamilyMember(index, member);
  };

  const handleDeleteFamilyMember = async (index: number) => {
    const member = beneficiaryData.familyMembers[index];
    if (member?.id) {
      try {
        await beneficiaryService.deleteFamilyDetails(member.id);
      } catch (error) {
        console.error("Error deleting family member:", error);
        return;
      }
    }
    deleteFamilyMember(index);
  };

  const handleUpdateDocument = (index: number, document: Document) => {
    updateDocument(index, document);
  };

  const handleDeleteDocument = async (index: number) => {
    const document = beneficiaryData.documents[index];
    if (document?.id) {
      try {
        await beneficiaryService.deleteDocumentDetails(document.id);
      } catch (error) {
        console.error("Error deleting document:", error);
        return;
      }
    }
    deleteDocument(index);
  };

  const handleUpdateEducationDetails = (
    index: number,
    data: EducationDetails,
  ) => {
    setSavedTabs((prev) => {
      const next = new Set(prev);
      next.delete(3);
      return next;
    });
    updateEducationDetails(index, data);
  };

  const handleAddEducationDetails = (data: EducationDetails) => {
    setSavedTabs((prev) => {
      const next = new Set(prev);
      next.delete(3);
      return next;
    });
    addEducationDetails(data);
  };

  const handleDeleteEducationDetails = async (index: number) => {
    const education = beneficiaryData.educationDetails[index];
    if (education?.id) {
      try {
        await beneficiaryService.deleteEducationDetails(education.id);
      } catch (error) {
        console.error("Error deleting education detail:", error);
        return;
      }
    }
    setSavedTabs((prev) => {
      const next = new Set(prev);
      next.delete(3);
      return next;
    });
    deleteEducationDetails(index);
  };

  const handleUpdateBankDetails = (index: number, data: BankDetail) => {
    setSavedTabs((prev) => {
      const next = new Set(prev);
      next.delete(4);
      return next;
    });
    updateBankDetails(index, data);
  };

  const handleAddBankDetails = (data: BankDetail) => {
    setSavedTabs((prev) => {
      const next = new Set(prev);
      next.delete(4);
      return next;
    });
    addBankDetails(data);
  };

  const handleDeleteBankDetails = async (index: number) => {
    const bank = beneficiaryData.bankDetails[index];
    if (bank?.id) {
      try {
        await beneficiaryService.deleteBankDetails(bank.id);
      } catch (error) {
        console.error("Error deleting bank detail:", error);
        return;
      }
    }
    setSavedTabs((prev) => {
      const next = new Set(prev);
      next.delete(4);
      return next;
    });
    deleteBankDetails(index);
  };

  // Load existing beneficiary if editing
  useEffect(() => {
    if (beneficiaryId) {
      loadBeneficiary();
    }
  }, [beneficiaryId]);

  const tabs = [
    {
      id: 0,
      label: isOrg ? "Organization Info" : "Personal Info",
      icon: "mgc_user_line",
    },
    {
      id: 1,
      label: isOrg ? "Key Personnel" : "Family Details",
      icon: "mgc_home_line",
    },
    { id: 2, label: "Documents", icon: "mgc_file_line" },
    { id: 3, label: "Education", icon: "mgc_book_line" },
    { id: 4, label: "Bank Details", icon: "mgc_bank_line" },
    { id: 5, label: "Program Enrollment", icon: "mgc_list_check_3_line" },
  ];

  const validatePersonalInfo = (): boolean => {
    const result = validatePersonalInfoForm(
      beneficiaryData.personalInfo,
      isOrg,
    );
    setErrors(result.errors);
    return result.isValid;
  };

  const loadBeneficiary = async () => {
    setIsLoading(true);
    try {
      const personalData = await beneficiaryService.getBeneficiaryById(
        beneficiaryId!,
      );

      const beneficiaryNumericId = Number(
        personalData.beneficiary_id ?? (personalData as any).beneficiaryId ?? 0,
      );

      if (!personalData || !beneficiaryNumericId) {
        throw new Error("Invalid beneficiary data");
      }

      updatePersonalInfo(personalData);
      setBeneficiaryIdForDetails(beneficiaryNumericId);

      const [familyData, docData, eduData, bankData] = await Promise.all([
        beneficiaryService.getFamilyDetailsByBeneficiaryId(
          beneficiaryNumericId,
        ),
        beneficiaryService.getDocumentDetailsByBeneficiaryId(
          beneficiaryNumericId,
        ),
        beneficiaryService.getEducationDetailsByBeneficiaryId(
          beneficiaryNumericId,
        ),
        beneficiaryService.getBankDetailsByBeneficiaryId(beneficiaryNumericId),
      ]);

      if (Array.isArray(familyData)) {
        familyData.forEach((member) => addFamilyMember(member));
      }

      if (Array.isArray(docData)) {
        docData.forEach((doc) => addDocument(doc));
      }

      if (Array.isArray(eduData)) {
        eduData.forEach((edu) => addEducationDetails(edu));
      }

      if (Array.isArray(bankData)) {
        bankData.forEach((bank) => addBankDetails(bank));
      }

      try {
        const enrollments =
          await beneficiaryService.getProgramEnrollmentsByBeneficiaryId(
            beneficiaryNumericId,
          );
        if (Array.isArray(enrollments)) {
          enrollments.forEach((e) => addProgramEnrollment(e));
        }
      } catch (err) {
        console.warn("Failed to load program enrollments:", err);
      }

      setSavedTabs(new Set([0, 1, 2, 3, 4]));
    } catch (error) {
      console.error(error);
      showErrorAlert("Error", "Failed to load beneficiary details");
    } finally {
      setIsLoading(false);
    }
  };

  // Returns new beneficiary id (number) when created, true when updated, false on failure
  const savePersonalInfoTab = async (): Promise<number | true | false> => {
    if (!validatePersonalInfo()) {
      showErrorAlert(
        "Validation Error",
        getFirstValidationMessage(
          validatePersonalInfoForm(beneficiaryData.personalInfo, isOrg).errors,
          `Please fill all required fields in ${isOrg ? "Organization Info" : "Personal Info"}`,
        ),
      );
      return false;
    }

    try {
      const updateId = beneficiaryIdForDetails || beneficiaryId;
      if (updateId) {
        // Update existing beneficiary (use numeric beneficiary id when available)
        await beneficiaryService.updateBeneficiary(
          String(updateId),
          beneficiaryData.personalInfo,
        );
      } else {
        // Create new beneficiary
        const response = await beneficiaryService.addBeneficiary(
          beneficiaryData.personalInfo,
        );
        const newIdRaw =
          (response &&
            (response.beneficiary_id ??
              response.add_beneficiary ??
              response.data?.beneficiary_id ??
              response.data?.add_beneficiary)) ??
          undefined;
        let newId: number | undefined = undefined;
        if (newIdRaw) {
          if (typeof newIdRaw === "number") {
            newId = newIdRaw;
          } else if (typeof newIdRaw === "string") {
            const match = newIdRaw.match(/^\(([^,]+),([^,]+),([^,\)]+)\)$/);
            if (match) {
              newId = Number(match[2]);
            } else {
              newId = Number(newIdRaw);
            }
          }
        }
        if (newId && !isNaN(newId)) {
          setBeneficiaryIdForDetails(newId);
          setSavedTabs((prev) => new Set([...prev, 0]));
          return newId;
        }
      }
      setSavedTabs((prev) => new Set([...prev, 0]));
      return true;
    } catch (error: any) {
      console.error("Error saving personal info:", error);
      handleErrorResponse(
        isOrg ? "Organization Info" : "Personal Info",
        "save",
        error,
      );
      return false;
    }
  };

  const saveFamilyDetailsTab = async (): Promise<boolean> => {
    try {
      let effectiveBeneficiaryId = beneficiaryIdForDetails;
      if (!effectiveBeneficiaryId) {
        const personalSaved = await savePersonalInfoTab();
        effectiveBeneficiaryId =
          typeof personalSaved === "number"
            ? personalSaved
            : beneficiaryIdForDetails;
        if (!effectiveBeneficiaryId) {
          showErrorAlert(
            "Error",
            `Please save ${isOrg ? "Organization Info" : "Personal Info"} first`,
          );
          return false;
        }
      }

      for (const member of beneficiaryData.familyMembers) {
        if (member.id) {
          // Update existing member
          await beneficiaryService.updateFamilyDetails(member.id, member);
        } else {
          // Create new member
          await beneficiaryService.createFamilyDetails({
            ...member,
            beneficiary_id: effectiveBeneficiaryId,
          });
        }
      }

      setSavedTabs((prev) => new Set([...prev, 1]));
      return true;
    } catch (error: any) {
      console.error("Error saving family details:", error);
      handleErrorResponse("Family Details", "save", error);
      return false;
    }
  };

  const saveDocumentsTab = async (): Promise<boolean> => {
    try {
      let effectiveBeneficiaryId = beneficiaryIdForDetails;
      if (!effectiveBeneficiaryId) {
        const personalSaved = await savePersonalInfoTab();
        effectiveBeneficiaryId =
          typeof personalSaved === "number"
            ? personalSaved
            : beneficiaryIdForDetails;
        if (!effectiveBeneficiaryId) {
          showErrorAlert(
            "Error",
            `Please save ${isOrg ? "Organization Info" : "Personal Info"} first`,
          );
          return false;
        }
      }

      for (const doc of beneficiaryData.documents) {
        const documentPayload: any = {
          beneficiary_id: effectiveBeneficiaryId,
          document_type: doc.document_type ?? null,
          document_number: doc.document_number ?? null,
          file_name: doc.file_name ?? doc.file?.name ?? undefined,
          file_url: doc.file_url ?? undefined,
          file_type: doc.file_type ?? doc.file?.type ?? undefined,
          file_size: doc.file_size ?? doc.file?.size ?? undefined,
          file_path: doc.file_path ?? undefined,
          thumbnail_url: doc.thumbnail_url ?? undefined,
          pf: doc.pf ?? undefined,
          status: doc.status ?? undefined,
        };

        if (doc.id) {
          await beneficiaryService.updateDocumentDetails(
            doc.id,
            documentPayload,
          );
        } else {
          await beneficiaryService.createDocumentDetails(documentPayload);
        }
      }

      setSavedTabs((prev) => new Set([...prev, 2]));
      return true;
    } catch (error: any) {
      console.error("Error saving documents:", error);
      handleErrorResponse("Documents", "save", error);
      return false;
    }
  };

  const saveEducationDetailsTab = async (): Promise<boolean> => {
    try {
      let effectiveBeneficiaryId = beneficiaryIdForDetails;
      if (!effectiveBeneficiaryId) {
        const personalSaved = await savePersonalInfoTab();
        effectiveBeneficiaryId =
          typeof personalSaved === "number"
            ? personalSaved
            : beneficiaryIdForDetails;
        if (!effectiveBeneficiaryId) {
          showErrorAlert(
            "Error",
            `Please save ${isOrg ? "Organization Info" : "Personal Info"} first`,
          );
          return false;
        }
      }

      for (const edu of beneficiaryData.educationDetails) {
        if (!edu || edu.education_status === null) continue;

        const eduData = { ...edu, beneficiary_id: effectiveBeneficiaryId };
        if (edu.id) {
          await beneficiaryService.updateEducationDetails(edu.id, eduData);
        } else {
          await beneficiaryService.createEducationDetails(eduData);
        }
      }

      setSavedTabs((prev) => new Set([...prev, 3]));
      return true;
    } catch (error: any) {
      console.error("Error saving education details:", error);
      handleErrorResponse("Education Details", "save", error);
      return false;
    }
  };

  const saveBankDetailsTab = async (): Promise<boolean> => {
    try {
      let effectiveBeneficiaryId = beneficiaryIdForDetails;
      if (!effectiveBeneficiaryId) {
        const personalSaved = await savePersonalInfoTab();
        effectiveBeneficiaryId =
          typeof personalSaved === "number"
            ? personalSaved
            : beneficiaryIdForDetails;
        if (!effectiveBeneficiaryId) {
          showErrorAlert(
            "Error",
            `Please save ${isOrg ? "Organization Info" : "Personal Info"} first`,
          );
          return false;
        }
      }

      for (const bank of beneficiaryData.bankDetails) {
        if (!bank || bank.account_type === null) continue;

        const bankData = { ...bank, beneficiary_id: effectiveBeneficiaryId };
        if (bank.id) {
          await beneficiaryService.updateBankDetails(bank.id, bankData);
        } else {
          await beneficiaryService.createBankDetails(bankData);
        }
      }

      setSavedTabs((prev) => new Set([...prev, 4]));
      return true;
    } catch (error: any) {
      console.error("Error saving bank details:", error);
      handleErrorResponse("Bank Details", "save", error);
      return false;
    }
  };

  const saveProgramEnrollmentTab = async (): Promise<boolean> => {
    // Nothing to save — treat as success
    if (!(beneficiaryData.programEnrollments || []).length) {
      setSavedTabs((prev) => new Set([...prev, 5]));
      return true;
    }
    try {
      let effectiveBeneficiaryId = beneficiaryIdForDetails;
      if (!effectiveBeneficiaryId) {
        const personalSaved = await savePersonalInfoTab();
        effectiveBeneficiaryId =
          typeof personalSaved === "number"
            ? personalSaved
            : beneficiaryIdForDetails;
        if (!effectiveBeneficiaryId) {
          showErrorAlert(
            "Error",
            `Please save ${isOrg ? "Organization Info" : "Personal Info"} first`,
          );
          return false;
        }
      }

      for (const [index, enrollment] of (
        beneficiaryData.programEnrollments || []
      ).entries()) {
        const payload = {
          ...enrollment,
          project_id: String(enrollment.project_id),
          program_id: enrollment.program_id
            ? String(enrollment.program_id)
            : undefined,
          beneficiary_id: effectiveBeneficiaryId,
        } as any;
        if (enrollment.id) {
          await beneficiaryService.updateProgramEnrollment(
            enrollment.id,
            payload,
          );
        } else {
          const created =
            await beneficiaryService.createProgramEnrollment(payload);
          // update local state with returned id if present
          if (created && created.id) {
            updateProgramEnrollment(index, created);
          }
        }
      }

      setSavedTabs((prev) => new Set([...prev, 5]));
      return true;
    } catch (error: any) {
      console.error("Error saving program enrollments:", error);
      handleErrorResponse("Program Enrollments", "save", error);
      return false;
    }
  };

  const saveCurrentTab = async (): Promise<number | boolean> => {
    return await saveTab(currentTab);
  };

  const saveTab = async (tabId: number): Promise<number | boolean> => {
    switch (tabId) {
      case 0:
        return await savePersonalInfoTab();
      case 1:
        return await saveFamilyDetailsTab();
      case 2:
        return await saveDocumentsTab();
      case 3:
        return await saveEducationDetailsTab();
      case 4:
        return await saveBankDetailsTab();
      case 5:
        return await saveProgramEnrollmentTab();
      default:
        return false;
    }
  };

  const handleNext = async () => {
    setIsSavingTab(true);
    try {
      const saved = await saveCurrentTab();
      if (saved && currentTab < tabs.length - 1) {
        setCurrentTab(currentTab + 1);
      }
    } finally {
      setIsSavingTab(false);
    }
  };

  const handlePrevious = () => {
    if (currentTab > 0) {
      setCurrentTab(currentTab - 1);
    }
  };

  const handleFinish = async () => {
    setIsSavingTab(true);
    try {
      const saved = await saveCurrentTab();
      if (!saved) return;

      const tabsToSave = tabs
        .map((tab) => tab.id)
        .filter((tabId) => tabId !== currentTab && !savedTabs.has(tabId));

      for (const tabId of tabsToSave) {
        const tabSaved = await saveTab(tabId);
        if (!tabSaved) return;
      }
    } finally {
      setIsSavingTab(false);
    }

    handleSuccessResponse(
      isOrg ? "Organization" : "Beneficiary",
      "saved",
      null,
    ).then(() => {
      navigate("/apps/beneficiary");
    });
  };

  return (
    <>
      <PageBreadcrumb
        title={
          beneficiaryId
            ? isOrg
              ? "Edit Organization"
              : "Edit Beneficiary"
            : isOrg
              ? "Create Organization"
              : "Create Beneficiary"
        }
        name={
          beneficiaryId
            ? isOrg
              ? "Edit Organization"
              : "Edit Beneficiary"
            : isOrg
              ? "Create Organization"
              : "Create Beneficiary"
        }
        breadCrumbItems={[
          "Apps",
          "Beneficiary",
          beneficiaryId ? "Edit" : "Create",
        ]}
      />

      <div className="grid lg:grid-cols-4 gap-6 mt-6">
        {/* LEFT SIDE - Icon */}
        <div className="col-span-1">
          <div className="card p-6">
            <div className="flex justify-between items-center mb-4">
              {/* <h4 className="card-title">
                {isOrg ? "Organization" : "Beneficiary"}
              </h4> */}
            </div>

            <div className="bg-gray-100 dark:bg-gray-800 rounded h-40 overflow-hidden flex items-center justify-center">
              {beneficiaryData.personalInfo.photo_url ? (
                <img
                  src={beneficiaryData.personalInfo.photo_url}
                  alt="Beneficiary"
                  className="object-contain w-full h-full"
                />
              ) : (
                <i className="mgc_user_3_line text-8xl text-gray-400"></i>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT SIDE - Form */}
        <div className="lg:col-span-3">
          <div className="card p-6">
            <div className="flex justify-between items-center mb-6">
              <p className="card-title">
                {beneficiaryId
                  ? isOrg
                    ? "Edit Organization"
                    : "Edit Beneficiary"
                  : isOrg
                    ? "Create Organization"
                    : "Create Beneficiary"}
              </p>
            </div>

            {/* Tab Navigation */}
            <div className="flex flex-wrap border-b">
              {tabs.map((tab) => {
                const isTabDisabled =
                  tab.id > 0 && !beneficiaryIdForDetails && !beneficiaryId;
                return (
                  <button
                    key={tab.id}
                    onClick={async () => {
                      if (isLoading || isSavingTab) return;
                      if (tab.id === currentTab) return;

                      if (isTabDisabled) {
                        setIsSavingTab(true);
                        try {
                          const saved = await savePersonalInfoTab();
                          if (saved) {
                            setCurrentTab(tab.id);
                          }
                        } finally {
                          setIsSavingTab(false);
                        }
                        return;
                      }
                      setCurrentTab(tab.id);
                    }}
                    className={`flex items-center gap-2 px-6 py-4 font-medium transition relative ${
                      isTabDisabled
                        ? "opacity-50 cursor-not-allowed text-gray-400"
                        : currentTab === tab.id
                          ? "text-primary border-b-2 border-primary"
                          : "text-gray-600 hover:text-primary"
                    }`}
                  >
                    <i className={`${tab.icon} text-lg`}></i>
                    {tab.label}
                    {savedTabs.has(tab.id) && (
                      <span className="absolute top-2 right-2">
                        <i className="mgc_check_circle_line text-green-600 text-sm"></i>
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            
            {/* Tab Content */}
            <div className="p-6">
              {isLoading ? (
                <div className="flex justify-center items-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary"></div>
                </div>
              ) : (
                <>
                  {currentTab === 0 && (
                    <PersonalInfoTab
                      data={beneficiaryData.personalInfo}
                      onUpdate={updatePersonalInfo}
                      errors={errors}
                      onClearError={clearError}
                    />
                  )}

                  {currentTab === 1 && (
                    <FamilyDetailsTab
                      members={beneficiaryData.familyMembers}
                      onAddMember={addFamilyMember}
                      onUpdateMember={handleUpdateFamilyMember}
                      onDeleteMember={handleDeleteFamilyMember}
                      entityType={isOrg ? "Organization" : "Person"}
                    />
                  )}

                  {currentTab === 2 && (
                    <DocumentTab
                      documents={beneficiaryData.documents}
                      onAddDocument={addDocument}
                      onUpdateDocument={handleUpdateDocument}
                      onDeleteDocument={handleDeleteDocument}
                    />
                  )}

                  {currentTab === 3 && (
                    <EducationTab
                      items={beneficiaryData.educationDetails}
                      onAddEducation={handleAddEducationDetails}
                      onUpdateEducation={handleUpdateEducationDetails}
                      onDeleteEducation={handleDeleteEducationDetails}
                    />
                  )}

                  {currentTab === 4 && (
                    <BankDetailsTab
                      items={beneficiaryData.bankDetails}
                      onAddBankDetail={handleAddBankDetails}
                      onUpdateBankDetail={handleUpdateBankDetails}
                      onDeleteBankDetail={handleDeleteBankDetails}
                    />
                  )}

                  {currentTab === 5 && (
                    <ProgramEnrollmentTab
                      enrollments={beneficiaryData.programEnrollments || []}
                      projects={projects || []}
                      programs={dropdowns.programs || []}
                      volunteers={dropdowns.volunteers || []}
                      onAdd={async (draft: any) => {
                        // ensure beneficiary saved when adding
                        let effectiveBeneficiaryId = beneficiaryIdForDetails;
                        if (!effectiveBeneficiaryId) {
                          const saved = await savePersonalInfoTab();
                          effectiveBeneficiaryId =
                            typeof saved === "number"
                              ? saved
                              : beneficiaryIdForDetails;
                        }
                        if (!effectiveBeneficiaryId) {
                          showErrorAlert(
                            "Error",
                            `Please save ${isOrg ? "Organization Info" : "Personal Info"} first`,
                          );
                          return;
                        }
                        try {
                          const created =
                            await beneficiaryService.createProgramEnrollment({
                              ...draft,
                              project_id: String(draft.project_id),
                              program_id: draft.program_id
                                ? String(draft.program_id)
                                : undefined,
                              beneficiary_id: effectiveBeneficiaryId,
                            });
                          addProgramEnrollment(
                            created && created.id
                              ? created
                              : {
                                  ...draft,
                                  id:
                                    created && created.id
                                      ? created.id
                                      : undefined,
                                },
                          );
                        } catch (err: any) {
                          if (err?.response?.data?.errors) throw err;
                          handleErrorResponse(
                            "Program Enrollments",
                            "create",
                            err,
                          );
                        }
                      }}
                      onUpdate={async (index: number, data: any) => {
                        try {
                          const payload = {
                            ...data,
                            project_id: String(data.project_id),
                            program_id: data.program_id
                              ? String(data.program_id)
                              : undefined,
                          };
                          if (data.id) {
                            await beneficiaryService.updateProgramEnrollment(
                              data.id,
                              payload,
                            );
                            updateProgramEnrollment(index, payload);
                          } else {
                            const created =
                              await beneficiaryService.createProgramEnrollment(
                                payload,
                              );
                            updateProgramEnrollment(
                              index,
                              created && created.id ? created : payload,
                            );
                          }
                        } catch (err: any) {
                          if (err?.response?.data?.errors) throw err;
                          handleErrorResponse(
                            "Program Enrollments",
                            "update",
                            err,
                          );
                        }
                      }}
                      onDelete={async (index: number) => {
                        const item = (beneficiaryData.programEnrollments || [])[
                          index
                        ];
                        if (item?.id) {
                          try {
                            await beneficiaryService.deleteProgramEnrollment(
                              item.id,
                            );
                          } catch (err) {
                            handleErrorResponse(
                              "Program Enrollments",
                              "delete",
                              err,
                            );
                            return;
                          }
                        }
                        deleteProgramEnrollment(index);
                      }}
                    />
                  )}

                  {/* Navigation Buttons */}
                  <div className="flex justify-between mt-8">
                    <div className="flex gap-3">
                      <button
                        onClick={handlePrevious}
                        disabled={currentTab === 0}
                        className="inline-flex items-center rounded-md border border-transparent bg-gray-400 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-gray-500 disabled:opacity-50"
                      >
                        <i className="mgc_arrow_left_line me-2"></i> Previous
                      </button>
                    </div>

                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={() => navigate("/apps/beneficiary")}
                        className="inline-flex items-center rounded-md border border-transparent bg-gray-400 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-gray-500"
                      >
                        Cancel
                      </button>
                      {currentTab === tabs.length - 1 ? (
                        <button
                          onClick={handleFinish}
                          disabled={isSubmitting || isSavingTab}
                          className="inline-flex items-center rounded-md border border-transparent bg-green-500 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-green-600 disabled:opacity-50"
                        >
                          <i className="mgc_check_line me-2"></i>
                          {isSavingTab ? "Saving..." : "Save & Finish"}
                        </button>
                      ) : (
                        <button
                          onClick={handleNext}
                          disabled={isSavingTab}
                          className="inline-flex items-center rounded-md border border-transparent bg-green-500 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-green-600 disabled:opacity-50"
                        >
                          {isSavingTab ? "Saving..." : "Save & Next"}{" "}
                          <i className="mgc_arrow_right_line ms-2"></i>
                        </button>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default BeneficiaryCreate;
