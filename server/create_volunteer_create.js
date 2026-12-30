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

    // Drop all variants just in case
    await client.query(`DROP FUNCTION IF EXISTS public.fn_volunteer_create(character varying, bigint, bigint, bigint, character varying, character varying, character varying, character varying, date, character varying, character varying, character varying, character varying, character varying, character varying, integer, character varying, character varying, character varying, character varying, character varying, character varying, character varying, date, character varying, character varying, character varying, date, bigint, character varying, character varying, character varying, character varying, character varying, character varying, boolean, character varying, character varying, character varying, character varying, integer, character varying, character varying, character varying, character varying, character varying, character varying, bigint, character varying, bigint, character varying, character varying, character varying, character varying, character varying, character varying, character varying, integer, character varying, character varying, character varying, date, character varying, date, character varying, character varying, character varying)`);

    // We recreate it with exactly 67 parameters and return SETOF volunteers
    await client.query(`
      CREATE OR REPLACE FUNCTION public.fn_volunteer_create(
        volunteer_code character varying,
        user_id bigint,
        branch_id bigint,
        department_id bigint,
        volunteer_type character varying,
        referral_source character varying,
        first_name character varying,
        last_name character varying,
        date_of_birth date,
        gender character varying,
        blood_group character varying,
        languages_known character varying,
        mobile character varying,
        email character varying,
        whatsapp_number character varying,
        travel_radius_km integer,
        occupation character varying,
        organisation_institution character varying,
        highest_qualification character varying,
        emergency_contact_name character varying,
        emergency_contact_relation character varying,
        emergency_contact_phone character varying,
        agreement_signed character varying,
        agreement_date date,
        police_verification character varying,
        photo_media_consent character varying,
        pocso_training character varying,
        joining_date date,
        coordinator_user_id bigint,
        status character varying,
        exit_reason character varying,
        coordinator_notes character varying,
        primary_skill_area character varying,
        specific_skills character varying,
        proficiency_level character varying,
        can_train_others boolean,
        first_aid_certified character varying,
        driving_licence character varying,
        available_days character varying,
        preferred_shift character varying,
        max_hours_per_week integer,
        willing_to_travel_outstation character varying,
        available_for_emergencies character varying,
        can_work_remotely character varying,
        unavailable_periods character varying,
        preferred_work_type character varying,
        preferred_cause_area character varying,
        preferred_project_id bigint,
        motivation character varying,
        created_by bigint,
        id_number character varying DEFAULT NULL::character varying,
        id_proof_file character varying DEFAULT NULL::character varying,
        nationality character varying DEFAULT NULL::character varying,
        mother_tongue character varying DEFAULT NULL::character varying,
        religion character varying DEFAULT NULL::character varying,
        designation_year_of_study character varying DEFAULT NULL::character varying,
        has_own_vehicle character varying DEFAULT NULL::character varying,
        years_of_experience integer DEFAULT NULL::integer,
        professional_licence_no character varying DEFAULT NULL::character varying,
        agreement_document character varying DEFAULT NULL::character varying,
        police_verification_file character varying DEFAULT NULL::character varying,
        police_verification_date date DEFAULT NULL::date,
        nda_confidentiality_signed character varying DEFAULT NULL::character varying,
        exit_date date DEFAULT NULL::date,
        software_digital_tools character varying DEFAULT NULL::character varying,
        any_professional_registration character varying DEFAULT NULL::character varying,
        id_proof_type character varying DEFAULT NULL::character varying
      )
      RETURNS SETOF volunteers
      LANGUAGE plpgsql
      AS $function$
      DECLARE
        v_code varchar := volunteer_code;
      BEGIN
        IF v_code IS NULL OR v_code = '' THEN
          v_code := public.fn_volunteer_next_code();
        END IF;

        RETURN QUERY
          INSERT INTO public.volunteers (
            volunteer_code, user_id, branch_id, department_id, volunteer_type, referral_source,
            first_name, last_name, date_of_birth, gender, blood_group, languages_known,
            mobile, email, whatsapp_number, travel_radius_km,
            occupation, organisation_institution, highest_qualification,
            emergency_contact_name, emergency_contact_relation, emergency_contact_phone,
            agreement_signed, agreement_date, police_verification, photo_media_consent, pocso_training,
            joining_date, coordinator_user_id, status, exit_reason, coordinator_notes,
            primary_skill_area, specific_skills, proficiency_level, can_train_others,
            first_aid_certified, driving_licence,
            available_days, preferred_shift, max_hours_per_week, willing_to_travel_outstation,
            available_for_emergencies, can_work_remotely, unavailable_periods,
            preferred_work_type, preferred_cause_area, preferred_project_id, motivation,
            created_by, updated_by,
            id_number, id_proof_file, nationality, mother_tongue, religion, designation_year_of_study,
            has_own_vehicle, years_of_experience, professional_licence_no, agreement_document,
            police_verification_file, police_verification_date, nda_confidentiality_signed, exit_date,
            software_digital_tools, any_professional_registration, id_proof_type
          )
          VALUES (
            v_code, user_id, branch_id, department_id, volunteer_type, referral_source,
            first_name, last_name, date_of_birth, gender, blood_group, languages_known,
            mobile, email, whatsapp_number, travel_radius_km,
            occupation, organisation_institution, highest_qualification,
            emergency_contact_name, emergency_contact_relation, emergency_contact_phone,
            agreement_signed, agreement_date, police_verification, photo_media_consent, pocso_training,
            joining_date, coordinator_user_id, COALESCE(status, 'active'), exit_reason, coordinator_notes,
            primary_skill_area, specific_skills, proficiency_level, can_train_others,
            first_aid_certified, driving_licence,
            available_days, preferred_shift, max_hours_per_week, willing_to_travel_outstation,
            available_for_emergencies, can_work_remotely, unavailable_periods,
            preferred_work_type, preferred_cause_area, preferred_project_id, motivation,
            created_by, created_by,
            id_number, id_proof_file, nationality, mother_tongue, religion, designation_year_of_study,
            has_own_vehicle, years_of_experience, professional_licence_no, agreement_document,
            police_verification_file, police_verification_date, nda_confidentiality_signed, exit_date,
            software_digital_tools, any_professional_registration, id_proof_type
          )
          RETURNING *;
      END;
      $function$;
    `);

    console.log("fn_volunteer_create recreated with EXACTLY 67 parameters!");

  } catch (err) {
    console.error('Error:', err.message);
  } finally {
    await client.end();
  }
}

run();
