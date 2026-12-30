import pool from "../db/db";
import webhookService from "../services/webhookService";

async function main() {
  try {
    console.log("Applying fixed stored procedures...");

    await pool.query(`
      DROP FUNCTION IF EXISTS public.fn_admin_get_organizations(text,text,timestamp with time zone,timestamp with time zone,text);
      DROP FUNCTION IF EXISTS public.fn_admin_get_subscriptions(text,text,timestamp with time zone,timestamp with time zone);
    `);

    // 1. fn_admin_get_organizations
    await pool.query(`
      CREATE OR REPLACE FUNCTION public.fn_admin_get_organizations(
        p_search text DEFAULT NULL::text, 
        p_status text DEFAULT NULL::text, 
        p_date_from timestamp with time zone DEFAULT NULL::timestamp with time zone, 
        p_date_to timestamp with time zone DEFAULT NULL::timestamp with time zone, 
        p_date_field text DEFAULT 'expiry'::text
      )
      RETURNS TABLE(
        id bigint, 
        org_id character varying, 
        name character varying, 
        slug character varying, 
        email character varying, 
        phone character varying, 
        status boolean, 
        computed_status character varying, 
        created_at timestamp without time zone, 
        subscription_start_date timestamp with time zone, 
        subscription_expiry_date timestamp with time zone, 
        plan_name character varying, 
        plan_code character varying, 
        user_count integer, 
        payment_status character varying, 
        latest_payment_amount numeric, 
        latest_payment_currency character varying, 
        latest_payment_method character varying, 
        latest_payment_date timestamp with time zone, 
        payment_count integer
      )
      LANGUAGE plpgsql
      STABLE
      AS $function$
      BEGIN
        RETURN QUERY
        WITH latest_payments AS (
          SELECT DISTINCT ON (op_lp.organization_id)
            op_lp.organization_id,
            op_lp.payment_status AS raw_payment_status,
            op_lp.amount AS raw_amount,
            op_lp.currency AS raw_currency,
            op_lp.payment_method AS raw_payment_method,
            op_lp.created_at AS raw_created_at
          FROM public.organization_payments op_lp
          ORDER BY op_lp.organization_id, op_lp.created_at DESC
        ),
        payment_counts AS (
          SELECT 
            op_pc.organization_id, 
            COUNT(*)::INT AS total_payments 
          FROM public.organization_payments op_pc 
          GROUP BY op_pc.organization_id
        )
        SELECT 
          o.id,
          o.org_id::VARCHAR AS org_id,
          o.name,
          o.slug,
          o.email,
          o.phone,
          o.status,
          public.fn_calculate_org_subscription_status(o.status, o.subscription_start_date, o.subscription_expiry_date, o.plan_code)::VARCHAR AS computed_status,
          o.created_at,
          o.subscription_start_date,
          o.subscription_expiry_date,
          (
            CASE 
              WHEN LOWER(COALESCE(o.plan_code, '')) IN ('free_trial', 'trial') OR public.fn_calculate_org_subscription_status(o.status, o.subscription_start_date, o.subscription_expiry_date, o.plan_code) = 'Trial' THEN
                CASE 
                  WHEN o.subscription_expiry_date IS NOT NULL AND o.subscription_start_date IS NOT NULL THEN
                    CONCAT(GREATEST(1, ROUND(EXTRACT(EPOCH FROM (o.subscription_expiry_date - o.subscription_start_date)) / 86400)), '-Day Free Trial')
                  WHEN o.subscription_expiry_date IS NOT NULL THEN
                    CONCAT(GREATEST(1, ROUND(EXTRACT(EPOCH FROM (o.subscription_expiry_date - o.created_at)) / 86400)), '-Day Free Trial')
                  ELSE 'Free Trial'
                END
              ELSE
                COALESCE(sp.name, 'Starter')
            END
          )::VARCHAR AS plan_name,
          COALESCE(o.plan_code, 'starter')::VARCHAR AS plan_code,
          COUNT(DISTINCT u.id)::INT AS user_count,
          (
            CASE 
              WHEN LOWER(COALESCE(lp.raw_payment_status, '')) IN ('paid', 'success', 'captured', 'completed') THEN 'Paid'
              WHEN LOWER(COALESCE(lp.raw_payment_status, '')) IN ('pending', 'created', 'authorized') THEN 'Pending'
              WHEN LOWER(COALESCE(lp.raw_payment_status, '')) IN ('failed', 'declined', 'cancelled', 'refunded') THEN 'Failed'
              WHEN LOWER(COALESCE(o.plan_code, '')) IN ('free_trial', 'trial') OR public.fn_calculate_org_subscription_status(o.status, o.subscription_start_date, o.subscription_expiry_date, o.plan_code) = 'Trial' THEN 'Free Trial'
              ELSE 'Unpaid'
            END
          )::VARCHAR AS payment_status,
          lp.raw_amount AS latest_payment_amount,
          lp.raw_currency::VARCHAR AS latest_payment_currency,
          lp.raw_payment_method::VARCHAR AS latest_payment_method,
          lp.raw_created_at AS latest_payment_date,
          COALESCE(pc.total_payments, 0)::INT AS payment_count
        FROM public.organizations o
        LEFT JOIN public.subscription_plans sp ON sp.id = o.plan_id
        LEFT JOIN public.users u ON u.organization_id = o.id
        LEFT JOIN latest_payments lp ON lp.organization_id = o.id
        LEFT JOIN payment_counts pc ON pc.organization_id = o.id
        WHERE (
          p_search IS NULL OR p_search = '' 
          OR LOWER(o.name) LIKE '%' || LOWER(p_search) || '%'
          OR LOWER(o.slug) LIKE '%' || LOWER(p_search) || '%'
          OR LOWER(COALESCE(o.email, '')) LIKE '%' || LOWER(p_search) || '%'
        )
        AND (
          p_status IS NULL OR p_status = '' OR p_status = 'All' 
          OR (p_status = 'Active' AND public.fn_calculate_org_subscription_status(o.status, o.subscription_start_date, o.subscription_expiry_date, o.plan_code) = 'Active')
          OR (p_status = 'Trial' AND public.fn_calculate_org_subscription_status(o.status, o.subscription_start_date, o.subscription_expiry_date, o.plan_code) = 'Trial')
          OR (p_status = 'Expired' AND public.fn_calculate_org_subscription_status(o.status, o.subscription_start_date, o.subscription_expiry_date, o.plan_code) = 'Expired')
          OR (p_status = 'Suspended' AND public.fn_calculate_org_subscription_status(o.status, o.subscription_start_date, o.subscription_expiry_date, o.plan_code) = 'Suspended')
        )
        AND (
          CASE 
            WHEN p_date_from IS NOT NULL AND p_date_to IS NOT NULL THEN
              CASE 
                WHEN p_date_field = 'created' THEN o.created_at >= p_date_from AND o.created_at <= p_date_to
                WHEN p_date_field = 'start' THEN o.subscription_start_date >= p_date_from AND o.subscription_start_date <= p_date_to
                ELSE o.subscription_expiry_date >= p_date_from AND o.subscription_expiry_date <= p_date_to
              END
            WHEN p_date_from IS NOT NULL THEN
              CASE 
                WHEN p_date_field = 'created' THEN o.created_at >= p_date_from
                WHEN p_date_field = 'start' THEN o.subscription_start_date >= p_date_from
                ELSE o.subscription_expiry_date >= p_date_from
              END
            WHEN p_date_to IS NOT NULL THEN
              CASE 
                WHEN p_date_field = 'created' THEN o.created_at <= p_date_to
                WHEN p_date_field = 'start' THEN o.subscription_start_date <= p_date_to
                ELSE o.subscription_expiry_date <= p_date_to
              END
            ELSE TRUE
          END
        )
        GROUP BY 
          o.id, 
          o.org_id, 
          o.name, 
          o.slug, 
          o.email, 
          o.phone, 
          o.status, 
          o.created_at, 
          o.updated_at,
          o.subscription_start_date, 
          o.subscription_expiry_date, 
          o.plan_id, 
          o.plan_code, 
          sp.name,
          lp.raw_payment_status,
          lp.raw_amount,
          lp.raw_currency,
          lp.raw_payment_method,
          lp.raw_created_at,
          pc.total_payments
        ORDER BY GREATEST(COALESCE(o.updated_at, o.created_at), COALESCE(lp.raw_created_at, o.created_at), o.created_at) DESC, o.id DESC;
      END;
      $function$;
    `);
    console.log("Updated fn_admin_get_organizations!");

    // 2. fn_admin_get_subscriptions
    await pool.query(`
      CREATE OR REPLACE FUNCTION public.fn_admin_get_subscriptions(
        p_search text DEFAULT NULL::text, 
        p_status text DEFAULT NULL::text, 
        p_date_from timestamp with time zone DEFAULT NULL::timestamp with time zone, 
        p_date_to timestamp with time zone DEFAULT NULL::timestamp with time zone
      )
      RETURNS TABLE(
        organization_id bigint, 
        organization_name character varying, 
        organization_slug character varying, 
        plan_id bigint, 
        plan_name character varying, 
        plan_code character varying, 
        price_inr numeric, 
        price_usd numeric, 
        billing_period character varying, 
        subscription_start_date timestamp with time zone, 
        subscription_expiry_date timestamp with time zone, 
        computed_status character varying, 
        user_count integer, 
        last_payment_date timestamp with time zone, 
        last_payment_amount numeric
      )
      LANGUAGE plpgsql
      STABLE
      AS $function$
      BEGIN
        RETURN QUERY
        SELECT 
          o.id AS organization_id,
          o.name AS organization_name,
          o.slug AS organization_slug,
          o.plan_id,
          (
            CASE 
              WHEN LOWER(COALESCE(o.plan_code, '')) IN ('free_trial', 'trial') OR public.fn_calculate_org_subscription_status(o.status, o.subscription_start_date, o.subscription_expiry_date, o.plan_code) = 'Trial' THEN
                CASE 
                  WHEN o.subscription_expiry_date IS NOT NULL AND o.subscription_start_date IS NOT NULL THEN
                    CONCAT(GREATEST(1, ROUND(EXTRACT(EPOCH FROM (o.subscription_expiry_date - o.subscription_start_date)) / 86400)), '-Day Free Trial')
                  WHEN o.subscription_expiry_date IS NOT NULL THEN
                    CONCAT(GREATEST(1, ROUND(EXTRACT(EPOCH FROM (o.subscription_expiry_date - o.created_at)) / 86400)), '-Day Free Trial')
                  ELSE 'Free Trial'
                END
              ELSE
                COALESCE(sp.name, 'Starter')
            END
          )::VARCHAR AS plan_name,
          COALESCE(o.plan_code, 'starter')::VARCHAR AS plan_code,
          COALESCE(sp.price_inr, 9999.00)::NUMERIC AS price_inr,
          COALESCE(sp.price_usd, 149.00)::NUMERIC AS price_usd,
          COALESCE(sp.billing_period, 'Year')::VARCHAR AS billing_period,
          o.subscription_start_date,
          o.subscription_expiry_date,
          public.fn_calculate_org_subscription_status(o.status, o.subscription_start_date, o.subscription_expiry_date, o.plan_code)::VARCHAR AS computed_status,
          COUNT(DISTINCT u.id)::INT AS user_count,
          MAX(op.created_at) AS last_payment_date,
          (
            SELECT op_sub.amount 
            FROM public.organization_payments op_sub 
            WHERE op_sub.organization_id = o.id 
            ORDER BY op_sub.created_at DESC 
            LIMIT 1
          ) AS last_payment_amount
        FROM public.organizations o
        LEFT JOIN public.subscription_plans sp ON sp.id = o.plan_id
        LEFT JOIN public.users u ON u.organization_id = o.id
        LEFT JOIN public.organization_payments op ON op.organization_id = o.id
        WHERE (
          p_search IS NULL OR p_search = '' 
          OR LOWER(o.name) LIKE '%' || LOWER(p_search) || '%'
          OR LOWER(o.slug) LIKE '%' || LOWER(p_search) || '%'
        )
        AND (
          p_status IS NULL OR p_status = '' OR p_status = 'All'
          OR public.fn_calculate_org_subscription_status(o.status, o.subscription_start_date, o.subscription_expiry_date, o.plan_code) = p_status
        )
        AND (
          (p_date_from IS NULL OR o.subscription_expiry_date >= p_date_from)
          AND (p_date_to IS NULL OR o.subscription_expiry_date <= p_date_to)
        )
        GROUP BY o.id, o.name, o.slug, o.plan_id, sp.name, o.plan_code, sp.price_inr, sp.price_usd, sp.billing_period, o.subscription_start_date, o.subscription_expiry_date, o.status, o.created_at, o.updated_at
        ORDER BY GREATEST(COALESCE(o.updated_at, o.created_at), COALESCE(MAX(op.created_at), o.created_at), o.created_at) DESC, o.id DESC;
      END;
      $function$;
    `);
    console.log("Updated fn_admin_get_subscriptions!");

    // Test both functions
    const orgs = await pool.query(
      `SELECT * FROM public.fn_admin_get_organizations($1, $2, $3, $4, $5)`,
      [null, null, null, null, "expiry"]
    );
    console.log("Organizations fetch SUCCESS! Count:", orgs.rows.length);
    console.log("Top Org:", { id: orgs.rows[0]?.id, name: orgs.rows[0]?.name, slug: orgs.rows[0]?.slug, status: orgs.rows[0]?.computed_status });

    const subs = await pool.query(
      `SELECT * FROM public.fn_admin_get_subscriptions($1, $2, $3, $4)`,
      [null, null, null, null]
    );
    console.log("Subscriptions fetch SUCCESS! Count:", subs.rows.length);
    console.log("Top Sub:", { id: subs.rows[0]?.organization_id, name: subs.rows[0]?.organization_name, plan: subs.rows[0]?.plan_name });
    const pays = await pool.query(
      `SELECT * FROM public.fn_admin_get_payments($1, $2, $3, $4, $5)`,
      [null, null, null, null, null]
    );
    console.log("Payments fetch SUCCESS! Count:", pays.rows.length);

    console.log("Creating webhook stored procedures in PostgreSQL...");

    // 1. fn_saas_webhook_log_capture
    await pool.query(`
      CREATE OR REPLACE FUNCTION public.fn_saas_webhook_log_capture(
        p_event_id character varying,
        p_event_type character varying,
        p_gateway character varying,
        p_payload jsonb,
        p_org_id bigint DEFAULT NULL::bigint,
        p_org_name character varying DEFAULT NULL::character varying,
        p_amount numeric DEFAULT NULL::numeric,
        p_currency character varying DEFAULT 'INR'::character varying
      )
      RETURNS bigint
      LANGUAGE plpgsql
      AS $function$
      DECLARE
        v_log_id bigint;
      BEGIN
        INSERT INTO public.saas_webhook_logs (
          event_id,
          event_type,
          gateway,
          payload,
          organization_id,
          organization_name,
          amount,
          currency,
          status,
          created_at
        ) VALUES (
          p_event_id,
          p_event_type,
          COALESCE(p_gateway, 'razorpay'),
          p_payload,
          p_org_id,
          p_org_name,
          p_amount,
          COALESCE(p_currency, 'INR'),
          'Captured',
          NOW()
        )
        RETURNING id INTO v_log_id;

        RETURN v_log_id;
      END;
      $function$;
    `);
    console.log("Created fn_saas_webhook_log_capture!");

    // 2. fn_saas_webhook_log_update_status
    await pool.query(`
      CREATE OR REPLACE FUNCTION public.fn_saas_webhook_log_update_status(
        p_log_id bigint,
        p_status character varying,
        p_org_id bigint DEFAULT NULL::bigint,
        p_org_name character varying DEFAULT NULL::character varying,
        p_amount numeric DEFAULT NULL::numeric,
        p_currency character varying DEFAULT NULL::character varying,
        p_invoice_number character varying DEFAULT NULL::character varying,
        p_error_message text DEFAULT NULL::text
      )
      RETURNS TABLE (
        id bigint,
        event_id character varying,
        event_type character varying,
        gateway character varying,
        organization_id bigint,
        organization_name character varying,
        amount numeric,
        currency character varying,
        invoice_number character varying,
        payload jsonb,
        status character varying,
        error_message text,
        created_at timestamp with time zone,
        processed_at timestamp with time zone
      )
      LANGUAGE plpgsql
      AS $function$
      BEGIN
        UPDATE public.saas_webhook_logs
        SET
          status = COALESCE(p_status, saas_webhook_logs.status),
          organization_id = COALESCE(p_org_id, saas_webhook_logs.organization_id),
          organization_name = COALESCE(p_org_name, saas_webhook_logs.organization_name),
          amount = COALESCE(p_amount, saas_webhook_logs.amount),
          currency = COALESCE(p_currency, saas_webhook_logs.currency),
          invoice_number = COALESCE(p_invoice_number, saas_webhook_logs.invoice_number),
          error_message = COALESCE(p_error_message, saas_webhook_logs.error_message),
          processed_at = NOW()
        WHERE saas_webhook_logs.id = p_log_id;

        RETURN QUERY
        SELECT
          l.id::bigint AS id,
          l.event_id,
          l.event_type,
          l.gateway,
          l.organization_id::bigint AS organization_id,
          l.organization_name,
          l.amount,
          l.currency,
          l.invoice_number,
          l.payload,
          l.status,
          l.error_message,
          l.created_at,
          l.processed_at
        FROM public.saas_webhook_logs l
        WHERE l.id = p_log_id;
      END;
      $function$;
    `);
    console.log("Created fn_saas_webhook_log_update_status!");

    // 3. fn_admin_get_webhook_logs
    await pool.query(`
      CREATE OR REPLACE FUNCTION public.fn_admin_get_webhook_logs(
        p_status character varying DEFAULT NULL::character varying,
        p_search text DEFAULT NULL::text,
        p_event_type character varying DEFAULT NULL::character varying,
        p_date_from timestamp with time zone DEFAULT NULL::timestamp with time zone,
        p_date_to timestamp with time zone DEFAULT NULL::timestamp with time zone
      )
      RETURNS TABLE (
        id bigint,
        event_id character varying,
        event_type character varying,
        gateway character varying,
        organization_id bigint,
        organization_name character varying,
        amount numeric,
        currency character varying,
        invoice_number character varying,
        payload jsonb,
        status character varying,
        error_message text,
        created_at timestamp with time zone,
        processed_at timestamp with time zone
      )
      LANGUAGE plpgsql
      STABLE
      AS $function$
      BEGIN
        RETURN QUERY
        SELECT 
          l.id::bigint AS id,
          l.event_id,
          l.event_type,
          l.gateway,
          l.organization_id::bigint AS organization_id,
          l.organization_name,
          l.amount,
          l.currency,
          l.invoice_number,
          l.payload,
          l.status,
          l.error_message,
          l.created_at,
          l.processed_at
        FROM public.saas_webhook_logs l
        WHERE (p_status IS NULL OR p_status = '' OR p_status = 'All' OR l.status = p_status)
          AND (p_event_type IS NULL OR p_event_type = '' OR p_event_type = 'All' OR l.event_type = p_event_type)
          AND (
            p_search IS NULL OR p_search = ''
            OR LOWER(l.event_id) LIKE '%' || LOWER(p_search) || '%'
            OR LOWER(COALESCE(l.organization_name, '')) LIKE '%' || LOWER(p_search) || '%'
            OR LOWER(COALESCE(l.invoice_number, '')) LIKE '%' || LOWER(p_search) || '%'
            OR LOWER(l.event_type) LIKE '%' || LOWER(p_search) || '%'
          )
          AND (p_date_from IS NULL OR l.created_at >= p_date_from)
          AND (p_date_to IS NULL OR l.created_at <= p_date_to)
        ORDER BY COALESCE(l.processed_at, l.created_at) DESC, l.created_at DESC, l.id DESC
        LIMIT 100;
      END;
      $function$;
    `);
    console.log("Created fn_admin_get_webhook_logs!");

    // Test functions
    const testCapture = await pool.query(`SELECT public.fn_saas_webhook_log_capture($1, $2, $3, $4, $5, $6, $7, $8) AS log_id`, [
      "test_evt_func_1",
      "payment.captured",
      "razorpay",
      JSON.stringify({ test: true }),
      null,
      null,
      9999,
      "INR"
    ]);
    const testLogId = testCapture.rows[0].log_id;
    console.log("fn_saas_webhook_log_capture returned log ID:", testLogId);

    const testUpdate = await pool.query(`SELECT * FROM public.fn_saas_webhook_log_update_status($1, $2, $3, $4, $5, $6, $7, $8)`, [
      testLogId,
      "Success",
      1,
      "Test Org",
      9999,
      "INR",
      "INV-TEST-001",
      null
    ]);
    console.log("fn_saas_webhook_log_update_status returned:", testUpdate.rows[0]);

    const testLogs = await pool.query(`SELECT * FROM public.fn_admin_get_webhook_logs(NULL, NULL, NULL, NULL, NULL)`);
    console.log("fn_admin_get_webhook_logs returned count:", testLogs.rows.length);

  } catch (err) {
    console.error("Migration error:", err);
  } finally {
    process.exit(0);
  }
}

main();
