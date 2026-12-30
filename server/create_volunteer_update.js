const { Client } = require('pg');

async function run() {
  const client = new Client({
    host: 'imorse-trust-management.postgres.database.azure.com',
    port: 5432,
    user: 'imtech_admin',
    password: 'Trust@321!',
    database: 'ngo_management',
    ssl: { rejectUnauthorized: false },
  });

  try {
    await client.connect();

    // Drop the problematic signature just in case
    try {
        await client.query(`DROP FUNCTION IF EXISTS public.fn_volunteer_update(integer, character varying, character varying, character varying, character varying, date, character varying, character varying, character varying, character varying, character varying, character varying, text, character varying, character varying, integer, character varying, character varying, character varying, character varying, character varying, character varying, character varying, date, character varying, character varying, character varying, date, integer, character varying, character varying, text, character varying, character varying, character varying, boolean, character varying, character varying, character varying, character varying, integer, character varying, character varying, character varying, text, character varying, character varying, integer, text, integer);`);
        await client.query(`DROP FUNCTION IF EXISTS public.fn_volunteer_update(integer, character varying, character varying, character varying, character varying, date, character varying, character varying, character varying, character varying, character varying, character varying, integer, character varying, character varying, character varying, character varying, character varying, character varying, character varying, date, character varying, character varying, character varying, date, integer, character varying, character varying, text, character varying, character varying, character varying, boolean, character varying, character varying, character varying, character varying, integer, character varying, character varying, character varying, text, character varying, character varying, integer, text, integer);`);
    } catch (e) { }

    await client.query(`
      CREATE OR REPLACE FUNCTION public.fn_volunteer_update(
        p_id integer,
        p_branch_id integer DEFAULT NULL::integer,
        p_department_id integer DEFAULT NULL::integer,
        p_volunteer_type character varying DEFAULT NULL::character varying,
        p_referral_source character varying DEFAULT NULL::character varying,
        p_first_name character varying DEFAULT NULL::character varying,
        p_last_name character varying DEFAULT NULL::character varying,
        p_date_of_birth date DEFAULT NULL::date,
        p_gender character varying DEFAULT NULL::character varying,
        p_blood_group character varying DEFAULT NULL::character varying,
        p_languages_known character varying DEFAULT NULL::character varying,
        p_mobile character varying DEFAULT NULL::character varying,
        p_email character varying DEFAULT NULL::character varying,
        p_whatsapp_number character varying DEFAULT NULL::character varying,
        p_travel_radius_km integer DEFAULT NULL::integer,
        p_occupation character varying DEFAULT NULL::character varying,
        p_organisation_institution character varying DEFAULT NULL::character varying,
        p_highest_qualification character varying DEFAULT NULL::character varying,
        p_emergency_contact_name character varying DEFAULT NULL::character varying,
        p_emergency_contact_relation character varying DEFAULT NULL::character varying,
        p_emergency_contact_phone character varying DEFAULT NULL::character varying,
        p_agreement_signed character varying DEFAULT NULL::character varying,
        p_agreement_date date DEFAULT NULL::date,
        p_police_verification character varying DEFAULT NULL::character varying,
        p_photo_media_consent character varying DEFAULT NULL::character varying,
        p_pocso_training character varying DEFAULT NULL::character varying,
        p_joining_date date DEFAULT NULL::date,
        p_coordinator_user_id integer DEFAULT NULL::integer,
        p_status character varying DEFAULT NULL::character varying,
        p_exit_reason character varying DEFAULT NULL::character varying,
        p_coordinator_notes text DEFAULT NULL::text,
        p_primary_skill_area character varying DEFAULT NULL::character varying,
        p_specific_skills character varying DEFAULT NULL::character varying,
        p_proficiency_level character varying DEFAULT NULL::character varying,
        p_can_train_others boolean DEFAULT NULL::boolean,
        p_first_aid_certified character varying DEFAULT NULL::character varying,
        p_driving_licence character varying DEFAULT NULL::character varying,
        p_available_days character varying DEFAULT NULL::character varying,
        p_preferred_shift character varying DEFAULT NULL::character varying,
        p_max_hours_per_week integer DEFAULT NULL::integer,
        p_willing_to_travel_outstation character varying DEFAULT NULL::character varying,
        p_available_for_emergencies character varying DEFAULT NULL::character varying,
        p_can_work_remotely character varying DEFAULT NULL::character varying,
        p_unavailable_periods text DEFAULT NULL::text,
        p_preferred_work_type character varying DEFAULT NULL::character varying,
        p_preferred_cause_area character varying DEFAULT NULL::character varying,
        p_preferred_project_id integer DEFAULT NULL::integer,
        p_motivation text DEFAULT NULL::text,
        p_updated_by integer DEFAULT NULL::integer,
        p_id_number character varying DEFAULT NULL::character varying,
        p_id_proof_file character varying DEFAULT NULL::character varying,
        p_nationality character varying DEFAULT NULL::character varying,
        p_mother_tongue character varying DEFAULT NULL::character varying,
        p_religion character varying DEFAULT NULL::character varying,
        p_designation_year_of_study character varying DEFAULT NULL::character varying,
        p_has_own_vehicle character varying DEFAULT NULL::character varying,
        p_years_of_experience integer DEFAULT NULL::integer,
        p_professional_licence_no character varying DEFAULT NULL::character varying,
        p_agreement_document character varying DEFAULT NULL::character varying,
        p_police_verification_file character varying DEFAULT NULL::character varying,
        p_police_verification_date date DEFAULT NULL::date,
        p_nda_confidentiality_signed character varying DEFAULT NULL::character varying,
        p_exit_date date DEFAULT NULL::date,
        p_software_digital_tools character varying DEFAULT NULL::character varying,
        p_any_professional_registration character varying DEFAULT NULL::character varying,
        p_id_proof_type character varying DEFAULT NULL::character varying
      )
      RETURNS integer
      LANGUAGE plpgsql
      AS $function$
      BEGIN
          UPDATE public.volunteers
          SET
              branch_id                   = COALESCE(p_branch_id, branch_id),
              department_id               = COALESCE(p_department_id, department_id),
              volunteer_type              = COALESCE(p_volunteer_type, volunteer_type),
              referral_source             = COALESCE(p_referral_source, referral_source),
              first_name                  = COALESCE(p_first_name, first_name),
              last_name                   = COALESCE(p_last_name, last_name),
              date_of_birth               = COALESCE(p_date_of_birth, date_of_birth),
              gender                      = COALESCE(p_gender, gender),
              blood_group                 = COALESCE(p_blood_group, blood_group),
              languages_known             = COALESCE(p_languages_known, languages_known),
              mobile                      = COALESCE(p_mobile, mobile),
              email                       = COALESCE(p_email, email),
              whatsapp_number             = COALESCE(p_whatsapp_number, whatsapp_number),
              travel_radius_km            = COALESCE(p_travel_radius_km, travel_radius_km),
              occupation                  = COALESCE(p_occupation, occupation),
              organisation_institution    = COALESCE(p_organisation_institution, organisation_institution),
              highest_qualification       = COALESCE(p_highest_qualification, highest_qualification),
              emergency_contact_name      = COALESCE(p_emergency_contact_name, emergency_contact_name),
              emergency_contact_relation  = COALESCE(p_emergency_contact_relation, emergency_contact_relation),
              emergency_contact_phone     = COALESCE(p_emergency_contact_phone, emergency_contact_phone),
              agreement_signed            = COALESCE(p_agreement_signed, agreement_signed),
              agreement_date              = COALESCE(p_agreement_date, agreement_date),
              police_verification         = COALESCE(p_police_verification, police_verification),
              photo_media_consent         = COALESCE(p_photo_media_consent, photo_media_consent),
              pocso_training              = COALESCE(p_pocso_training, pocso_training),
              joining_date                = COALESCE(p_joining_date, joining_date),
              coordinator_user_id         = COALESCE(p_coordinator_user_id, coordinator_user_id),
              status                      = COALESCE(p_status, status),
              exit_reason                 = COALESCE(p_exit_reason, exit_reason),
              coordinator_notes           = COALESCE(p_coordinator_notes, coordinator_notes),
              primary_skill_area          = COALESCE(p_primary_skill_area, primary_skill_area),
              specific_skills             = COALESCE(p_specific_skills, specific_skills),
              proficiency_level           = COALESCE(p_proficiency_level, proficiency_level),
              can_train_others            = COALESCE(p_can_train_others, can_train_others),
              first_aid_certified         = COALESCE(p_first_aid_certified, first_aid_certified),
              driving_licence             = COALESCE(p_driving_licence, driving_licence),
              available_days              = COALESCE(p_available_days, available_days),
              preferred_shift             = COALESCE(p_preferred_shift, preferred_shift),
              max_hours_per_week          = COALESCE(p_max_hours_per_week, max_hours_per_week),
              willing_to_travel_outstation = COALESCE(p_willing_to_travel_outstation, willing_to_travel_outstation),
              available_for_emergencies   = COALESCE(p_available_for_emergencies, available_for_emergencies),
              can_work_remotely           = COALESCE(p_can_work_remotely, can_work_remotely),
              unavailable_periods         = COALESCE(p_unavailable_periods, unavailable_periods),
              preferred_work_type         = COALESCE(p_preferred_work_type, preferred_work_type),
              preferred_cause_area        = COALESCE(p_preferred_cause_area, preferred_cause_area),
              preferred_project_id        = COALESCE(p_preferred_project_id, preferred_project_id),
              motivation                  = COALESCE(p_motivation, motivation),
              updated_by                  = COALESCE(p_updated_by, updated_by),
              id_number                   = COALESCE(p_id_number, id_number),
              id_proof_file               = COALESCE(p_id_proof_file, id_proof_file),
              nationality                 = COALESCE(p_nationality, nationality),
              mother_tongue               = COALESCE(p_mother_tongue, mother_tongue),
              religion                    = COALESCE(p_religion, religion),
              designation_year_of_study   = COALESCE(p_designation_year_of_study, designation_year_of_study),
              has_own_vehicle             = COALESCE(p_has_own_vehicle, has_own_vehicle),
              years_of_experience         = COALESCE(p_years_of_experience, years_of_experience),
              professional_licence_no     = COALESCE(p_professional_licence_no, professional_licence_no),
              agreement_document          = COALESCE(p_agreement_document, agreement_document),
              police_verification_file    = COALESCE(p_police_verification_file, police_verification_file),
              police_verification_date    = COALESCE(p_police_verification_date, police_verification_date),
              nda_confidentiality_signed  = COALESCE(p_nda_confidentiality_signed, nda_confidentiality_signed),
              exit_date                   = COALESCE(p_exit_date, exit_date),
              software_digital_tools      = COALESCE(p_software_digital_tools, software_digital_tools),
              any_professional_registration = COALESCE(p_any_professional_registration, any_professional_registration),
              id_proof_type               = COALESCE(p_id_proof_type, id_proof_type),
              updated_at                  = NOW()
          WHERE id = p_id
            AND is_deleted = FALSE;
          
          RETURN p_id;
      END;
      $function$;
    `);
    
    console.log("fn_volunteer_update recreated with 66 parameters!");

  } catch (err) {
    console.error('Error:', err.message);
  } finally {
    await client.end();
  }
}

run();
