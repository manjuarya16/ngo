import type { UseFormRegister, FieldErrors } from "react-hook-form";
import type { VolunteerFormData } from "@/schemas/volunteerSchema";
import {
  Field,
  SectionTitle,
  makeRenderSelect,
  makeRenderFieldErrors,
  makeInputCls,
} from "./components";
import type { VolunteerMaster } from "@/interface/volunteerMasterInterface";

interface SkillsTabProps {
  volunteerMasters: VolunteerMaster[];
  register: UseFormRegister<VolunteerFormData>;
  errors: FieldErrors<VolunteerFormData>;
  watch?: any;
}

const SkillsTab = ({
  volunteerMasters,
  register,
  errors,
  watch,
}: SkillsTabProps) => {
  const renderSelect = makeRenderSelect(register, errors, watch);
  const renderFieldErrors = makeRenderFieldErrors(errors);
  const cls = makeInputCls(errors);

  const getOptions = (type: string) =>
    volunteerMasters
      .filter((m) => m.master_type === type && m.is_active)
      .map((m) => ({ label: m.name, value: m.name }));

  return (
    <>
      {/* ── Skills & Expertise ── */}
      <SectionTitle title="Skills & Expertise" />
      <div className="grid md:grid-cols-3 gap-4">
        <Field label="Primary Skill Area">
          {renderSelect("primary_skill_area", getOptions("primary_skill_area"))}
          {renderFieldErrors("primary_skill_area")}
        </Field>
        <Field label="Specific Skills / Competencies" colSpan={2}>
          <input
            type="text"
            className={cls("specific_skills")}
            placeholder="e.g. First aid, Canva, Marathi translation, Excel"
            {...register("specific_skills")}
            maxLength={255}
          />
          {renderFieldErrors("specific_skills")}
        </Field>
        <Field label="Proficiency Level">
          {renderSelect("proficiency_level", getOptions("proficiency_level"))}
          {renderFieldErrors("proficiency_level")}
        </Field>
        <Field label="Can Train Others">
          <select
            className={cls("can_train_others")}
            value={String(watch ? (watch("can_train_others") ? "true" : "false") : "false")}
            {...register("can_train_others", {
              setValueAs: (v) => v === "true" || v === true,
            })}
          >
            <option value="false">No</option>
            <option value="true">Yes</option>
          </select>
          {renderFieldErrors("can_train_others")}
        </Field>
        <Field label="First Aid Certified">
          {renderSelect("first_aid_certified", getOptions("first_aid_certified"))}
          {renderFieldErrors("first_aid_certified")}
        </Field>
        <Field label="Driving Licence">
          {renderSelect("driving_licence", getOptions("driving_licence"))}
          {renderFieldErrors("driving_licence")}
        </Field>
      </div>

      {/* ── Availability ── */}
      <SectionTitle title="Availability" />
      <div className="grid md:grid-cols-3 gap-4">
        <Field label="Available Days">
          {renderSelect("available_days", getOptions("available_days"))}
          {renderFieldErrors("available_days")}
        </Field>
        <Field label="Preferred Shift">
          {renderSelect("preferred_shift", getOptions("preferred_shift"))}
          {renderFieldErrors("preferred_shift")}
        </Field>
        <Field label="Max Hours per Week">
          <input
            type="text"
            className={cls("max_hours_per_week")}
            placeholder="e.g. 12"
            {...register("max_hours_per_week", { valueAsNumber: true })}
            onInput={(e) => {
              const input = e.target as HTMLInputElement;
              input.value = input.value.replace(/[^0-9]/g, "");
            }}
          />
          {renderFieldErrors("max_hours_per_week")}
        </Field>
        <Field label="Willing to Travel Outstation">
          {renderSelect("willing_to_travel_outstation", getOptions("willing_to_travel_outstation"))}
          {renderFieldErrors("willing_to_travel_outstation")}
        </Field>
        <Field label="Available for Emergencies">
          {renderSelect("available_for_emergencies", getOptions("available_for_emergencies"))}
          {renderFieldErrors("available_for_emergencies")}
        </Field>
        <Field label="Can Work Remotely">
          {renderSelect("can_work_remotely", getOptions("can_work_remotely"))}
          {renderFieldErrors("can_work_remotely")}
        </Field>
        <Field label="Unavailable / Blackout Periods" colSpan={3}>
          <textarea
            className={cls("unavailable_periods")}
            rows={2}
            placeholder="e.g. Exam period Nov–Dec, not available in summer holidays"
            {...register("unavailable_periods")}
          />
          {renderFieldErrors("unavailable_periods")}
        </Field>
      </div>

      {/* ── Preferences ── */}
      <SectionTitle title="Preferences" />
      <div className="grid md:grid-cols-3 gap-4">
        <Field label="Preferred Work Type">
          {renderSelect("preferred_work_type", getOptions("preferred_work_type"))}
          {renderFieldErrors("preferred_work_type")}
        </Field>
        <Field label="Preferred Cause Area">
          <input
            type="text"
            className={cls("preferred_cause_area")}
            placeholder="e.g. Child health, Women, Disaster"
            {...register("preferred_cause_area")}
          />
          {renderFieldErrors("preferred_cause_area")}
        </Field>
        <Field label="Why They Joined / Motivation" colSpan={3}>
          <textarea
            className={cls("motivation")}
            rows={3}
            placeholder="In their own words — useful for engagement and recognition"
            {...register("motivation")}
          />
          {renderFieldErrors("motivation")}
        </Field>
      </div>
    </>
  );
};

export default SkillsTab;
