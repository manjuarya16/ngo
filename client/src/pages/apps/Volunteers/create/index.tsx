import { useEffect, useState, useCallback, useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type {
  FieldError,
  FieldErrors,
  FieldValues,
  Resolver,
} from "react-hook-form";
import { PageBreadcrumb } from "@/components";
import { useVolunteerStore } from "@/store/volunteerStore";
import { useVolunteerMasterStore } from "@/store/volunteerMasterStore";
import { useAuthStore, useBranchStore, useDepartmentStore, useUserStore } from "@/store";
import commonAPI from "@/helpers/api/common";
import { useAuthorization } from "@/hooks/useAuthorization";
import { showInfoAlert } from "@/utils/swalAlert";
import {
  volunteerSchema,
  type VolunteerFormData,
} from "@/schemas/volunteerSchema";
import ImageUploader from "@/components/ImageUploader";
import RegistrationTab from "./registrationtab";
import SkillsTab from "./skillstab";

// Custom resolver that properly handles Zod errors without throwing
const createSafeResolver = (schema: any) => {
  const baseResolver = zodResolver(schema);
  return async (values: any, context: any, options: any) => {
    try {
      return await baseResolver(values, context, options);
    } catch (error: any) {
      // If zodResolver throws, structure the errors properly
      if (error?.issues) {
        const errors: FieldErrors<FieldValues> = {};
        error.issues.forEach((issue: any) => {
          const path = issue.path[0];
          if (path) {
            errors[path] = { message: issue.message };
          }
        });
        return { values: {}, errors };
      }
      throw error;
    }
  };
};

const VolunteersCreate = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editId = searchParams.get("id") ? Number(searchParams.get("id")) : null;

  const { branches, getBranches } = useBranchStore();
  const { departments, fetchDepartments } = useDepartmentStore();
  const { volunteerMasters, fetchAllVolunteerMaster } = useVolunteerMasterStore();
  const { users, fetchUsers } = useUserStore();
  const { user: currentUser } = useAuthorization();
  const {
    selectedVolunteer,
    loading,
    addVolunteer,
    updateVolunteer,
    fetchNextCode,
    clearSelected,
    fetchVolunteerById,
  } = useVolunteerStore();
  const { user } = useAuthStore();

  const [nextCode, setNextCode] = useState<string>("");
  const [activeTab, setActiveTab] = useState<"registration" | "skills">(
    "registration",
  );
  const [savedVolunteerId, setSavedVolunteerId] = useState<number | null>(
    editId,
  );
  const [profileFile, setProfileFile] = useState<File | null>(null);
  const [profilePreview, setProfilePreview] = useState<string>("");
  const [states, setStates] = useState<Array<any>>([]);
  const [cities, setCities] = useState<Array<any>>([]);

  const {
    register,
    reset,
    setValue,
    watch,
    trigger,
    getValues,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<VolunteerFormData>({
    resolver: createSafeResolver(volunteerSchema),
    defaultValues: { status: "active", address_type: "home" },
    mode: "onChange",
    reValidateMode: "onChange",
  });

  // ─── Fields per tab ───────────────────────────────────────────────────────────

  const registrationFields: Array<keyof VolunteerFormData> = [
    "volunteer_code",
    "volunteer_type",
    "referral_source",
    "first_name",
    "last_name",
    "date_of_birth",
    "age",
    "gender",
    "blood_group",
    "languages_known",
    "id_proof_type",
    "id_number",
    "nationality",
    "mother_tongue",
    "religion",
    "id_proof_file",
    "mobile",
    "email",
    "password" as any,
    "whatsapp_number",
    "address" as any,
    "state_id" as any,
    "city_id" as any,
    "pincode" as any,
    "country" as any,
    "address_type" as any,
    "travel_radius_km",
    "occupation",
    "organisation_institution",
    "highest_qualification",
    "designation_year_of_study",
    "years_of_experience",
    "professional_licence_no",
    "any_professional_registration",
    "software_digital_tools",
    "has_own_vehicle",
    "emergency_contact_name",
    "emergency_contact_relation",
    "emergency_contact_phone",
    "agreement_signed",
    "agreement_date",
    "agreement_document",
    "police_verification",
    "police_verification_date",
    "police_verification_file",
    "photo_media_consent",
    "pocso_training",
    "nda_confidentiality_signed",
    "branch_id",
    "department_id",
    "joining_date",
    "coordinator_user_id",
    "status",
    "exit_reason",
    "exit_date",
    "coordinator_notes",
  ];

  const skillsFields: Array<keyof VolunteerFormData> = [
    "primary_skill_area",
    "specific_skills",
    "proficiency_level",
    "can_train_others",
    "first_aid_certified",
    "driving_licence",
    "available_days",
    "preferred_shift",
    "max_hours_per_week",
    "willing_to_travel_outstation",
    "available_for_emergencies",
    "can_work_remotely",
    "unavailable_periods",
    "preferred_work_type",
    "preferred_cause_area",
    "preferred_project_id",
    "motivation",
  ];

  const stateId = watch("state_id" as any);

  const fileToDataUrl = (file: File) =>
    new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

  const uploadProfileImage = useCallback(
    async (file: File, userId?: number | null) => {
      if (!file?.name || !userId) return;
      const dataUrl = await fileToDataUrl(file);
      const uploadResp = await commonAPI.uploadBase64ToDb({
        tableName: "users",
        columnName: "profile_img",
        recordId: Number(userId),
        filename: file.name,
        content: dataUrl,
      });
      if (uploadResp?.data?.data?.profile_img) {
        setProfilePreview(uploadResp.data.data.profile_img);
      }
    },
    [],
  );

  const uploadVolunteerDocument = async (file: File, columnName: string, recordId: number) => {
    if (!file?.name || !recordId) return;
    try {
      const dataUrl = await fileToDataUrl(file);
      await commonAPI.uploadBase64ToDb({
        tableName: "volunteers",
        columnName: columnName,
        recordId: recordId,
        filename: file.name,
        content: dataUrl,
      });
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || "Upload failed";
      showInfoAlert(`Failed to upload ${columnName.replace(/_/g, " ")}: ${msg}`);
      throw err;
    }
  };

  // ─── Branch / department options ─────────────────────────────────────────────

  const branchOptions = useMemo(() => {
    const list = [...branches];
    const selectedBranchId = selectedVolunteer?.branch_id;
    if (
      selectedBranchId &&
      !list.some((b: any) => String(b.id) === String(selectedBranchId))
    ) {
      list.push({
        id: selectedBranchId,
        name: selectedVolunteer?.branch_name || `Branch #${selectedBranchId}`,
      });
    }
    return list;
  }, [branches, selectedVolunteer]);

  const departmentOptions = useMemo(() => {
    const list = [...departments];
    const selectedDepartmentId = selectedVolunteer?.department_id;
    if (
      selectedDepartmentId &&
      !list.some((d: any) => String(d.id) === String(selectedDepartmentId))
    ) {
      list.push({
        id: selectedDepartmentId,
        name:
          selectedVolunteer?.department_name ||
          `Department #${selectedDepartmentId}`,
      });
    }
    return list;
  }, [departments, selectedVolunteer]);

  // ─── Bootstrap ───────────────────────────────────────────────────────────────

  useEffect(() => {
    getBranches();
    fetchDepartments();
    fetchAllVolunteerMaster();
    fetchUsers();
    fetchNextCode().then((code) => code && setNextCode(code));
    return () => clearSelected();
  }, [getBranches, fetchDepartments, fetchAllVolunteerMaster, fetchUsers, fetchNextCode, clearSelected]);

  useEffect(() => {
    (async () => {
      try {
        const res = await commonAPI.getStates();
        if (res?.data?.data) {
          const raw = res.data.data || [];
          const dedupedByName = Array.from(
            new Map(
              raw.map((s: any) => [s.name?.toString().trim().toLowerCase(), s]),
            ).values(),
          );
          setStates(dedupedByName as any[]);
        }
      } catch (err) {
        console.error("Failed to fetch states:", err);
      }
    })();
  }, []);

  useEffect(() => {
    if (editId) {
      fetchVolunteerById(editId);
    }
  }, [editId, fetchVolunteerById]);

  // ─── State → city cascade ─────────────────────────────────────────────────────

  const loadCitiesForState = useCallback(async (id: number) => {
    try {
      const res = await commonAPI.getCitiesByState(id);
      const raw = res?.data?.data || [];
      const filtered = raw.filter(
        (c: any) =>
          c &&
          (c.name || c.city || c.city_name || c.value) &&
          (c.name || c.city || c.city_name || c.value).toString().trim() !== "",
      );
      if (filtered.length > 0) {
        setCities(filtered);
        return;
      }
      const sc = await commonAPI.getStateCities();
      const matchedState = (sc?.data?.data?.states || []).find(
        (s: any) => s.id === id || s.id === Number(id),
      );
      setCities(
        (matchedState?.cities || []).filter(
          (c: any) =>
            c &&
            (c.name || c.city || c.city_name || c.value) &&
            (c.name || c.city || c.city_name || c.value).toString().trim() !==
            "",
        ),
      );
    } catch {
      setCities([]);
    }
  }, []);

  const handleStateChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const id = parseInt(e.target.value) || undefined;
    const selected = states.find((s) => s.id === id);
    setValue("state_id" as any, id);
    setValue("state" as any, selected ? selected.name : "");
    setValue("city_id" as any, undefined);
    setValue("city" as any, "");
    setCities([]);
    if (id) loadCitiesForState(id);
  };

  const handleCityChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const id = parseInt(e.target.value) || undefined;
    const selectedCity = cities.find((c) => c.id === id);
    const cityName = selectedCity
      ? selectedCity.name ||
      selectedCity.city ||
      selectedCity.city_name ||
      selectedCity.value ||
      ""
      : "";
    setValue("city_id" as any, id);
    setValue("city" as any, cityName);
  };

  // ─── Populate on edit ─────────────────────────────────────────────────────────

  useEffect(() => {
    if (editId && selectedVolunteer) {
      reset({
        volunteer_code: selectedVolunteer.volunteer_code || "",
        volunteer_type: selectedVolunteer.volunteer_type != null ? String(selectedVolunteer.volunteer_type) : "",
        referral_source: selectedVolunteer.referral_source != null ? String(selectedVolunteer.referral_source) : "",
        first_name: selectedVolunteer.first_name,
        last_name: selectedVolunteer.last_name,
        date_of_birth: selectedVolunteer.date_of_birth || "",
        id_number: selectedVolunteer.id_number || "",
        id_proof_type: selectedVolunteer.id_proof_type != null ? String(selectedVolunteer.id_proof_type) : "",
        nationality: selectedVolunteer.nationality != null ? String(selectedVolunteer.nationality) : "",
        mother_tongue: selectedVolunteer.mother_tongue || "",
        religion: selectedVolunteer.religion != null ? String(selectedVolunteer.religion) : "",
        gender: selectedVolunteer.gender != null ? String(selectedVolunteer.gender) : "",
        blood_group: selectedVolunteer.blood_group != null ? String(selectedVolunteer.blood_group) : "",
        languages_known: selectedVolunteer.languages_known || "",
        mobile: selectedVolunteer.mobile,
        email: selectedVolunteer.email || "",
        password: (selectedVolunteer as any).password || "",
        whatsapp_number: selectedVolunteer.whatsapp_number || "",
        address: (selectedVolunteer as any).address || "",
        state_id: (selectedVolunteer as any).state_id ?? undefined,
        city_id: (selectedVolunteer as any).city_id ?? undefined,
        pincode: (selectedVolunteer as any).pincode || (selectedVolunteer as any).postal_code || "",
        country: (selectedVolunteer as any).country || "",
        address_type: (selectedVolunteer as any).address_type || "home",
        travel_radius_km: selectedVolunteer.travel_radius_km ?? undefined,
        occupation: selectedVolunteer.occupation != null ? String(selectedVolunteer.occupation) : "",
        organisation_institution:
          selectedVolunteer.organisation_institution || "",
        highest_qualification: selectedVolunteer.highest_qualification != null ? String(selectedVolunteer.highest_qualification) : "",
        designation_year_of_study: selectedVolunteer.designation_year_of_study || "",
        years_of_experience: selectedVolunteer.years_of_experience ?? undefined,
        professional_licence_no: selectedVolunteer.professional_licence_no || "",
        any_professional_registration: selectedVolunteer.any_professional_registration || "",
        software_digital_tools: selectedVolunteer.software_digital_tools || "",
        emergency_contact_name: selectedVolunteer.emergency_contact_name || "",
        emergency_contact_relation:
          selectedVolunteer.emergency_contact_relation || "",
        emergency_contact_phone:
          selectedVolunteer.emergency_contact_phone || "",
        agreement_signed: selectedVolunteer.agreement_signed != null ? String(selectedVolunteer.agreement_signed) : "",
        agreement_date: selectedVolunteer.agreement_date || "",
        police_verification: selectedVolunteer.police_verification != null ? String(selectedVolunteer.police_verification) : "",
        police_verification_date: selectedVolunteer.police_verification_date || "",
        photo_media_consent: selectedVolunteer.photo_media_consent != null ? String(selectedVolunteer.photo_media_consent) : "",
        pocso_training: selectedVolunteer.pocso_training != null ? String(selectedVolunteer.pocso_training) : "",
        branch_id: selectedVolunteer.branch_id
          ? Number(selectedVolunteer.branch_id)
          : undefined,
        department_id: selectedVolunteer.department_id
          ? Number(selectedVolunteer.department_id)
          : undefined,
        joining_date: selectedVolunteer.joining_date || "",
        coordinator_user_id: selectedVolunteer.coordinator_user_id ?? undefined,
        status: selectedVolunteer.status || "active",
        exit_reason: selectedVolunteer.exit_reason != null ? String(selectedVolunteer.exit_reason) : "",
        exit_date: selectedVolunteer.exit_date || "",
        coordinator_notes: selectedVolunteer.coordinator_notes || "",
        primary_skill_area: selectedVolunteer.primary_skill_area != null ? String(selectedVolunteer.primary_skill_area) : "",
        specific_skills: selectedVolunteer.specific_skills || "",
        proficiency_level: selectedVolunteer.proficiency_level != null ? String(selectedVolunteer.proficiency_level) : "",
        can_train_others: selectedVolunteer.can_train_others ?? false,
        first_aid_certified: selectedVolunteer.first_aid_certified != null ? String(selectedVolunteer.first_aid_certified) : "",
        driving_licence: selectedVolunteer.driving_licence != null ? String(selectedVolunteer.driving_licence) : "",
        available_days: selectedVolunteer.available_days != null ? String(selectedVolunteer.available_days) : "",
        preferred_shift: selectedVolunteer.preferred_shift != null ? String(selectedVolunteer.preferred_shift) : "",
        max_hours_per_week: selectedVolunteer.max_hours_per_week ?? undefined,
        willing_to_travel_outstation:
          selectedVolunteer.willing_to_travel_outstation != null ? String(selectedVolunteer.willing_to_travel_outstation) : "",
        available_for_emergencies:
          selectedVolunteer.available_for_emergencies != null ? String(selectedVolunteer.available_for_emergencies) : "",
        can_work_remotely: selectedVolunteer.can_work_remotely != null ? String(selectedVolunteer.can_work_remotely) : "",
        unavailable_periods: selectedVolunteer.unavailable_periods || "",
        preferred_work_type: selectedVolunteer.preferred_work_type != null ? String(selectedVolunteer.preferred_work_type) : "",
        preferred_cause_area: selectedVolunteer.preferred_cause_area || "",
        preferred_project_id:
          selectedVolunteer.preferred_project_id ?? undefined,
        motivation: selectedVolunteer.motivation || "",
        has_own_vehicle: selectedVolunteer.has_own_vehicle != null ? String(selectedVolunteer.has_own_vehicle) : "",
        nda_confidentiality_signed: selectedVolunteer.nda_confidentiality_signed != null ? String(selectedVolunteer.nda_confidentiality_signed) : "",
      });
      if (selectedVolunteer.profile_img) {
        setProfilePreview(selectedVolunteer.profile_img);
      }
      if ((selectedVolunteer as any).state_id) {
        loadCitiesForState((selectedVolunteer as any).state_id);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editId, selectedVolunteer, reset]);

  // ─── Tab submit handlers ──────────────────────────────────────────────────────

  const handleSaveRegistration = async () => {
    // Validate only registration tab fields — trigger manually
    const isValid = await trigger(registrationFields).catch(() => false);
    if (!isValid) {
      setTimeout(() => {
        const errorKeys = Object.keys(errors);
        const firstKey = registrationFields.find((f) =>
          errorKeys.includes(f as string),
        );
        if (firstKey) {
          const el = document.querySelector(`[name="${firstKey}"]`);
          if (el) {
            el.scrollIntoView({ behavior: "smooth", block: "center" });
            (el as HTMLElement).focus?.();
          }
        }
      }, 50);
      return;
    }

    const data = getValues();

    // Password is required on create
    if (!editId && !data.password) {
      showInfoAlert("Password is required to create a new volunteer account.");
      return;
    }
    const payload: any = {
      volunteer_code: data.volunteer_code,
      volunteer_type: data.volunteer_type,
      referral_source: data.referral_source,
      first_name: data.first_name,
      last_name: data.last_name,
      date_of_birth: data.date_of_birth,
      id_number: data.id_number,
      nationality: data.nationality,
      mother_tongue: data.mother_tongue,
      religion: data.religion,
      gender: data.gender,
      blood_group: data.blood_group,
      languages_known: data.languages_known,
      mobile: data.mobile,
      email: data.email,
      password: data.password,
      whatsapp_number: data.whatsapp_number,
      address: (data as any).address,
      state_id: (data as any).state_id ?? null,
      city_id: (data as any).city_id ?? null,
      pincode: (data as any).pincode,
      country: (data as any).country,
      address_type: (data as any).address_type,
      travel_radius_km: data.travel_radius_km ?? null,
      occupation: data.occupation,
      organisation_institution: data.organisation_institution,
      highest_qualification: data.highest_qualification,
      designation_year_of_study: data.designation_year_of_study,
      years_of_experience: data.years_of_experience ?? null,
      professional_licence_no: data.professional_licence_no,
      any_professional_registration: data.any_professional_registration,
      software_digital_tools: data.software_digital_tools,
      has_own_vehicle: data.has_own_vehicle,
      emergency_contact_name: data.emergency_contact_name,
      emergency_contact_relation: data.emergency_contact_relation,
      emergency_contact_phone: data.emergency_contact_phone,
      agreement_signed: data.agreement_signed,
      agreement_date: data.agreement_date,
      police_verification: data.police_verification,
      police_verification_date: data.police_verification_date,
      photo_media_consent: data.photo_media_consent,
      pocso_training: data.pocso_training,
      nda_confidentiality_signed: data.nda_confidentiality_signed,
      branch_id: data.branch_id ?? null,
      department_id: data.department_id ?? null,
      coordinator_user_id:
        data.coordinator_user_id && Number(data.coordinator_user_id) > 0
          ? Number(data.coordinator_user_id)
          : null,
      status: data.status,
      exit_reason: data.exit_reason,
      exit_date: data.exit_date,
      coordinator_notes: data.coordinator_notes,
      id_proof_type: data.id_proof_type,
    };

    try {
      // Process files to Base64
      const getFile = (field: any) => {
        if (field instanceof File) return field;
        if (field && field.length > 0 && field[0] instanceof File) return field[0];
        return null;
      };

      const idProofFile = getFile((data as any).id_proof_file);
      const agreementDoc = getFile((data as any).agreement_document);
      const policeFile = getFile((data as any).police_verification_file);

      if (!editId) {
        if (!idProofFile) {
          showInfoAlert("ID Proof Photo is required.");
          return;
        }
        if (!agreementDoc) {
          showInfoAlert("Agreement Document is required.");
          return;
        }
      }

      // We upload these files after the volunteer is created/updated

      const volunteerId = Number(savedVolunteerId || editId);
      let createdId = volunteerId;
      if (volunteerId) {
        payload.updated_by = currentUser?.id;
        await updateVolunteer(volunteerId, payload);
      } else {
        payload.created_by = currentUser?.id;
        const created = await addVolunteer(payload);
        if (created?.id) {
          setSavedVolunteerId(created.id);
          createdId = created.id;
        }
        if (profileFile && created?.user_id) {
          await uploadProfileImage(profileFile, created.user_id);
        }
      }

      if (idProofFile && createdId) {
        await uploadVolunteerDocument(idProofFile, "id_proof_file", createdId);
      }
      if (agreementDoc && createdId) {
        await uploadVolunteerDocument(agreementDoc, "agreement_document", createdId);
      }
      if (policeFile && createdId) {
        await uploadVolunteerDocument(policeFile, "police_verification_file", createdId);
      }

      setActiveTab("skills");
    } catch {
      // errors handled by store
    }
  };

  const handleSaveSkills = async () => {
    // Validate only skills tab fields
    const isValid = await trigger(skillsFields).catch(() => false);
    if (!isValid) {
      setTimeout(() => {
        const errorKeys = Object.keys(errors);
        const firstKey = skillsFields.find((f) =>
          errorKeys.includes(f as string),
        );
        if (firstKey) {
          const el = document.querySelector(`[name="${firstKey}"]`);
          if (el) {
            el.scrollIntoView({ behavior: "smooth", block: "center" });
            (el as HTMLElement).focus?.();
          }
        }
      }, 50);
      return;
    }

    const volunteerId = Number(savedVolunteerId || editId);
    if (!volunteerId) return;

    const data = getValues();
    const payload: any = {
      volunteer_code: data.volunteer_code,
      volunteer_type: data.volunteer_type,
      referral_source: data.referral_source,
      first_name: data.first_name,
      last_name: data.last_name,
      date_of_birth: data.date_of_birth,
      id_number: data.id_number,
      nationality: data.nationality,
      mother_tongue: data.mother_tongue,
      religion: data.religion,
      gender: data.gender,
      blood_group: data.blood_group,
      languages_known: data.languages_known,
      mobile: data.mobile,
      email: data.email,
      whatsapp_number: data.whatsapp_number,
      address: (data as any).address,
      state_id: (data as any).state_id ?? null,
      city_id: (data as any).city_id ?? null,
      pincode: (data as any).pincode,
      country: (data as any).country,
      address_type: (data as any).address_type,
      travel_radius_km: data.travel_radius_km ?? null,
      occupation: data.occupation,
      organisation_institution: data.organisation_institution,
      highest_qualification: data.highest_qualification,
      designation_year_of_study: data.designation_year_of_study,
      years_of_experience: data.years_of_experience ?? null,
      professional_licence_no: data.professional_licence_no,
      any_professional_registration: data.any_professional_registration,
      software_digital_tools: data.software_digital_tools,
      has_own_vehicle: data.has_own_vehicle,
      emergency_contact_name: data.emergency_contact_name,
      emergency_contact_relation: data.emergency_contact_relation,
      emergency_contact_phone: data.emergency_contact_phone,
      agreement_signed: data.agreement_signed,
      agreement_date: data.agreement_date,
      police_verification: data.police_verification,
      police_verification_date: data.police_verification_date,
      photo_media_consent: data.photo_media_consent,
      pocso_training: data.pocso_training,
      nda_confidentiality_signed: data.nda_confidentiality_signed,
      branch_id: data.branch_id ?? null,
      department_id: data.department_id ?? null,
      coordinator_user_id:
        data.coordinator_user_id && Number(data.coordinator_user_id) > 0
          ? Number(data.coordinator_user_id)
          : null,
      status: data.status,
      exit_reason: data.exit_reason,
      exit_date: data.exit_date,
      coordinator_notes: data.coordinator_notes,
      id_proof_type: data.id_proof_type,
      primary_skill_area: data.primary_skill_area,
      specific_skills: data.specific_skills,
      proficiency_level: data.proficiency_level,
      can_train_others: data.can_train_others,
      first_aid_certified: data.first_aid_certified,
      driving_licence: data.driving_licence,
      available_days: data.available_days,
      preferred_shift: data.preferred_shift,
      max_hours_per_week: data.max_hours_per_week ?? null,
      willing_to_travel_outstation: data.willing_to_travel_outstation,
      available_for_emergencies: data.available_for_emergencies,
      can_work_remotely: data.can_work_remotely,
      unavailable_periods: data.unavailable_periods,
      preferred_work_type: data.preferred_work_type,
      preferred_cause_area: data.preferred_cause_area,
      preferred_project_id: data.preferred_project_id ?? null,
      motivation: data.motivation,
      updated_by: currentUser?.id,
    };

    try {
      await updateVolunteer(volunteerId, payload);
      navigate("/apps/volunteers");
    } catch {
      // errors handled by store
    }
  };

  const isEdit = Boolean(editId);
  const pageTitle = isEdit ? "Edit Volunteer" : "Register Volunteer";

  return (
    <>
      <PageBreadcrumb
        title={pageTitle}
        name={pageTitle}
        breadCrumbItems={["Apps", "Volunteers", pageTitle]}
      />

      <div className="grid lg:grid-cols-4 gap-6">
        <div className="col-span-1 flex flex-col gap-6">
          <div className="card p-6">
            <div className="rounded p-4">
              <ImageUploader
                accept="image/*"
                maxSize={5}
                centered={true}
                previewSize={96}
                label="Upload Profile"
                required={false}
                onImageUpload={async (file: File, preview: string) => {
                  setProfileFile(file);
                  if (preview) setProfilePreview(preview);
                  const userId = selectedVolunteer?.user_id;
                  if (!userId) return;
                  try {
                    await uploadProfileImage(file, userId);
                  } catch (err) {
                    console.error("Profile upload failed:", err);
                  }
                }}
                preview={profilePreview}
                onUpload={async () => {
                  if (selectedVolunteer?.user_id) return;
                  showInfoAlert(
                    "Info",
                    "Please save the user first to upload the profile image.",
                  );
                }}
              />
            </div>
          </div>
        </div>

        <div className="lg:col-span-3">
          <div className="card">
            {/* ── Tab bar ── */}
            <div className="px-6 pt-4 border-b border-gray-200 dark:border-gray-700">
              <div className="flex gap-1">
                {(["registration", "skills"] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    disabled={tab === "skills" && !savedVolunteerId}
                    className={`px-4 py-2.5 text-sm font-medium rounded-t-lg transition-colors ${activeTab === tab
                        ? "bg-white dark:bg-gray-800 text-primary border-b-2 border-primary"
                        : tab === "skills" && !savedVolunteerId
                          ? "text-gray-300 dark:text-gray-600 cursor-not-allowed"
                          : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
                      }`}
                    onClick={() =>
                      !(tab === "skills" && !savedVolunteerId) &&
                      setActiveTab(tab)
                    }
                  >
                    {tab === "registration" ? (
                      <>
                        <i className="mgc_user_add_line me-1"></i> Registration
                      </>
                    ) : (
                      <>
                        <i className="mgc_puzzle_line me-1"></i> Skills &
                        Availability
                      </>
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-6">
              {/* No onSubmit — each tab button calls its own handler via onClick */}
              <form noValidate>
                {activeTab === "registration" && (
                  <RegistrationTab
                    volunteerMasters={volunteerMasters.filter((m) => m.is_active)}
                    register={register}
                    errors={errors}
                    watch={watch}
                    trigger={trigger}
                    isEdit={isEdit}
                    nextCode={nextCode || ""}
                    volunteerCode={selectedVolunteer?.volunteer_code}
                    stateId={stateId}
                    states={states}
                    cities={cities}
                    watchCityId={watch("city_id" as any)}
                    branchOptions={branchOptions}
                    departmentOptions={departmentOptions}
                    existingIdProof={selectedVolunteer?.id_proof_file ?? undefined}
                    existingAgreement={selectedVolunteer?.agreement_document ?? undefined}
                    existingPoliceVerification={selectedVolunteer?.police_verification_file ?? undefined}
                    users={users}
                    onStateChange={handleStateChange}
                    onCityChange={handleCityChange}
                    onNextTab={() => setActiveTab("skills")}
                    onCancel={() => navigate("/apps/volunteers")}
                  />
                )}

                {activeTab === "skills" && (
                  <SkillsTab
                    volunteerMasters={volunteerMasters.filter((m) => m.is_active)}
                    register={register}
                    errors={errors}
                    watch={watch}
                  />
                )}

                {/* ── Form actions ── */}
                <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
                  <button
                    type="button"
                    className="inline-flex items-center rounded-md bg-slate-200 dark:bg-slate-700 px-4 py-2 text-sm font-medium text-gray-800 dark:text-gray-200 hover:bg-slate-300"
                    onClick={() => navigate("/apps/volunteers")}
                  >
                    Cancel
                  </button>
                  {activeTab === "skills" && (
                    <button
                      type="button"
                      className="inline-flex items-center rounded-md bg-blue-50 dark:bg-blue-900/30 px-4 py-2 text-sm font-medium text-blue-600 dark:text-blue-300 hover:bg-blue-100"
                      onClick={() => setActiveTab("registration")}
                    >
                      <i className="mgc_arrow_left_line me-1"></i>
                      Back to Registration
                    </button>
                  )}
                  <button
                    type="button"
                    className={`inline-flex items-center rounded-md border border-transparent px-4 py-2 text-sm font-medium text-white shadow-sm disabled:opacity-50 ${activeTab === "registration"
                        ? "bg-blue-500 hover:bg-blue-600"
                        : "bg-green-500 hover:bg-green-600"
                      }`}
                    disabled={isSubmitting || loading}
                    onClick={
                      activeTab === "registration"
                        ? handleSaveRegistration
                        : handleSaveSkills
                    }
                  >
                    {(isSubmitting || loading) && (
                      <i className="mgc_loading_4_line animate-spin me-1"></i>
                    )}
                    {activeTab === "registration" ? (
                      <>
                        Save & Next{" "}
                        <i className="mgc_arrow_right_line ms-1"></i>
                      </>
                    ) : isEdit ? (
                      "Save Changes"
                    ) : (
                      "Register Volunteer"
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default VolunteersCreate;
