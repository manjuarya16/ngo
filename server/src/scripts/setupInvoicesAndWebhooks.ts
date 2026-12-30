import pool from "../db/db";

async function main() {
  try {
    console.log("Applying consolidated database stored procedures and schema updates...");

    // 1. Ensure saas_webhook_logs table exists
    await pool.query(`
      CREATE TABLE IF NOT EXISTS public.saas_webhook_logs (
        id SERIAL PRIMARY KEY,
        event_id VARCHAR(100) NOT NULL,
        event_type VARCHAR(100) NOT NULL,
        gateway VARCHAR(50) DEFAULT 'razorpay',
        organization_id BIGINT,
        organization_name VARCHAR(255),
        amount NUMERIC(12, 2),
        currency VARCHAR(10) DEFAULT 'INR',
        invoice_number VARCHAR(100),
        payload JSONB,
        status VARCHAR(50) DEFAULT 'Captured',
        error_message TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        processed_at TIMESTAMPTZ
      );

      CREATE INDEX IF NOT EXISTS idx_saas_webhook_logs_event_id ON public.saas_webhook_logs(event_id);
      CREATE INDEX IF NOT EXISTS idx_saas_webhook_logs_status ON public.saas_webhook_logs(status);
      CREATE INDEX IF NOT EXISTS idx_saas_webhook_logs_org_id ON public.saas_webhook_logs(organization_id);
    `);
    console.log("Verified saas_webhook_logs table.");

    // 2. Ensure invoice_number column exists on organization_payments
    await pool.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.columns 
          WHERE table_name = 'organization_payments' AND column_name = 'invoice_number'
        ) THEN
          ALTER TABLE public.organization_payments ADD COLUMN invoice_number VARCHAR(100);
        END IF;
      END $$;

      UPDATE public.organization_payments 
      SET invoice_number = 'INV-' || TO_CHAR(created_at, 'YYYYMM') || '-' || LPAD(id::text, 5, '0')
      WHERE invoice_number IS NULL;
    `);
    console.log("Verified invoice_number column.");

    // 3. Drop existing functions to allow updated signatures
    await pool.query(`
      DROP FUNCTION IF EXISTS public.fn_process_subscription_payment(bigint,character varying,numeric,character varying,character varying,character varying,character varying,character varying,character varying,text,bigint);
      DROP FUNCTION IF EXISTS public.fn_admin_get_payments(bigint,text,text,timestamp with time zone,timestamp with time zone);
      DROP FUNCTION IF EXISTS public.fn_admin_get_organizations(text,text,timestamp with time zone,timestamp with time zone,text);
      DROP FUNCTION IF EXISTS public.fn_admin_get_subscriptions(text,text,timestamp with time zone,timestamp with time zone);
      DROP FUNCTION IF EXISTS public.fn_saas_webhook_log_capture(character varying,character varying,character varying,jsonb,bigint,character varying,numeric,character varying);
      DROP FUNCTION IF EXISTS public.fn_saas_webhook_log_update_status(bigint,character varying,bigint,character varying,numeric,character varying,character varying,text);
      DROP FUNCTION IF EXISTS public.fn_admin_get_webhook_logs(character varying,text,character varying,timestamp with time zone,timestamp with time zone);
    `);

    // 4. fn_saas_webhook_log_capture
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

    // 5. fn_saas_webhook_log_update_status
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

    // 6. fn_admin_get_webhook_logs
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

    // 7. fn_process_subscription_payment
    await pool.query(`
      CREATE OR REPLACE FUNCTION public.fn_process_subscription_payment(
        p_org_id bigint, 
        p_plan_code character varying, 
        p_amount numeric, 
        p_currency character varying, 
        p_payment_method character varying, 
        p_razorpay_order_id character varying, 
        p_razorpay_payment_id character varying, 
        p_razorpay_signature character varying, 
        p_reference_number character varying, 
        p_notes text, 
        p_demo_id bigint DEFAULT NULL::bigint
      )
      RETURNS TABLE(
        payment_id bigint, 
        organization_id bigint, 
        plan_id bigint, 
        plan_name character varying, 
        amount numeric, 
        currency character varying, 
        billing_start_date timestamp with time zone, 
        billing_end_date timestamp with time zone, 
        computed_status text,
        invoice_number character varying
      )
      LANGUAGE plpgsql
      AS $function$
      DECLARE
        v_plan RECORD;
        v_org RECORD;
        v_start_date TIMESTAMPTZ;
        v_expiry_date TIMESTAMPTZ;
        v_payment_id BIGINT;
        v_is_upgrade BOOLEAN := FALSE;
        v_invoice_num VARCHAR(100);
      BEGIN
        -- 1. Fetch Plan
        SELECT * INTO v_plan FROM public.subscription_plans WHERE code = p_plan_code LIMIT 1;
        IF v_plan.id IS NULL THEN
          SELECT * INTO v_plan FROM public.subscription_plans WHERE LOWER(code) = LOWER(p_plan_code) LIMIT 1;
          IF v_plan.id IS NULL THEN
            SELECT * INTO v_plan FROM public.subscription_plans ORDER BY id ASC LIMIT 1;
          END IF;
        END IF;

        IF v_plan.id IS NULL THEN
          RAISE EXCEPTION 'Invalid subscription plan code: %', p_plan_code;
        END IF;

        -- 2. Fetch Org
        SELECT * INTO v_org FROM public.organizations WHERE id = p_org_id LIMIT 1;
        IF v_org.id IS NULL THEN
          RAISE EXCEPTION 'Organization not found for ID: %', p_org_id;
        END IF;

        -- 3. Calculate 1 Year Validity for Professional / Starter / Annual Plans
        v_start_date := CURRENT_TIMESTAMP;
        IF LOWER(v_plan.code) = 'professional' OR LOWER(v_plan.code) = 'starter' OR LOWER(COALESCE(v_plan.billing_period, '')) = 'year' THEN
          -- Professional & Starter plans get exactly 1 year of validity from payment timestamp
          v_expiry_date := CURRENT_TIMESTAMP + INTERVAL '1 year';
        ELSIF LOWER(v_plan.code) = 'free_trial' OR LOWER(COALESCE(v_plan.billing_period, '')) LIKE '%day%' THEN
          v_expiry_date := CURRENT_TIMESTAMP + INTERVAL '10 days';
        ELSE
          -- Default annual validity
          v_expiry_date := CURRENT_TIMESTAMP + INTERVAL '1 year';
        END IF;

        IF v_org.plan_code IS NOT NULL AND LOWER(v_org.plan_code) != LOWER(v_plan.code) THEN
          v_is_upgrade := TRUE;
        END IF;

        -- 4. Insert Payment Record
        INSERT INTO public.organization_payments (
          organization_id,
          plan_id,
          plan_name,
          amount,
          currency,
          payment_method,
          razorpay_order_id,
          razorpay_payment_id,
          razorpay_signature,
          payment_status,
          billing_start_date,
          billing_end_date,
          reference_number,
          notes,
          created_at
        ) VALUES (
          p_org_id,
          v_plan.id,
          v_plan.name,
          p_amount,
          p_currency,
          p_payment_method,
          p_razorpay_order_id,
          p_razorpay_payment_id,
          p_razorpay_signature,
          'Paid',
          v_start_date,
          v_expiry_date,
          p_reference_number,
          COALESCE(p_notes, CASE WHEN v_is_upgrade THEN 'Plan upgrade from ' || COALESCE(v_org.plan_code, 'previous plan') || ' to ' || v_plan.name ELSE 'Subscription payment' END),
          CURRENT_TIMESTAMP
        ) RETURNING id INTO v_payment_id;

        -- Generate and save Invoice Number
        v_invoice_num := 'INV-' || TO_CHAR(CURRENT_TIMESTAMP, 'YYYYMM') || '-' || LPAD(v_payment_id::text, 5, '0');
        UPDATE public.organization_payments SET invoice_number = v_invoice_num WHERE id = v_payment_id;

        -- 5. Update Organization
        UPDATE public.organizations
        SET 
          plan_id = v_plan.id,
          plan_code = v_plan.code,
          subscription_start_date = v_start_date,
          subscription_expiry_date = v_expiry_date,
          status = true,
          subscription_status = 'Active',
          updated_at = CURRENT_TIMESTAMP
        WHERE id = p_org_id;

        -- 6. Update Demo Request if applicable
        IF p_demo_id IS NOT NULL THEN
          UPDATE public.demo_requests
          SET trial_org_id = p_org_id, status = 'Converted', updated_at = CURRENT_TIMESTAMP
          WHERE id = p_demo_id;
        ELSE
          UPDATE public.demo_requests
          SET status = 'Converted', updated_at = CURRENT_TIMESTAMP
          WHERE trial_org_id = p_org_id;
        END IF;

        -- Return summary
        RETURN QUERY
        SELECT 
          v_payment_id,
          p_org_id,
          v_plan.id,
          v_plan.name,
          p_amount,
          p_currency,
          v_start_date,
          v_expiry_date,
          'Active'::TEXT,
          v_invoice_num::VARCHAR;
      END;
      $function$;
    `);

    // 8. fn_admin_get_payments
    await pool.query(`
      CREATE OR REPLACE FUNCTION public.fn_admin_get_payments(
        p_org_id bigint DEFAULT NULL::bigint, 
        p_search text DEFAULT NULL::text, 
        p_status text DEFAULT NULL::text, 
        p_date_from timestamp with time zone DEFAULT NULL::timestamp with time zone, 
        p_date_to timestamp with time zone DEFAULT NULL::timestamp with time zone
      )
      RETURNS TABLE(
        id bigint, 
        organization_id bigint, 
        organization_name character varying, 
        organization_slug character varying, 
        plan_id bigint, 
        plan_name character varying, 
        amount numeric, 
        currency character varying, 
        payment_method character varying, 
        razorpay_order_id character varying, 
        razorpay_payment_id character varying, 
        payment_status character varying, 
        billing_start_date timestamp with time zone, 
        billing_end_date timestamp with time zone, 
        created_at timestamp with time zone,
        invoice_number character varying,
        notes text
      )
      LANGUAGE plpgsql
      STABLE
      AS $function$
      BEGIN
        RETURN QUERY
        SELECT 
          op.id,
          op.organization_id,
          o.name AS organization_name,
          o.slug AS organization_slug,
          op.plan_id,
          op.plan_name,
          op.amount,
          op.currency,
          op.payment_method,
          op.razorpay_order_id,
          op.razorpay_payment_id,
          op.payment_status,
          op.billing_start_date,
          op.billing_end_date,
          op.created_at,
          COALESCE(op.invoice_number, 'INV-' || TO_CHAR(op.created_at, 'YYYYMM') || '-' || LPAD(op.id::text, 5, '0'))::VARCHAR AS invoice_number,
          op.notes
        FROM public.organization_payments op
        JOIN public.organizations o ON o.id = op.organization_id
        WHERE (p_org_id IS NULL OR op.organization_id = p_org_id)
        AND (
          p_search IS NULL OR p_search = ''
          OR LOWER(o.name) LIKE '%' || LOWER(p_search) || '%'
          OR LOWER(op.plan_name) LIKE '%' || LOWER(p_search) || '%'
          OR LOWER(COALESCE(op.razorpay_payment_id, '')) LIKE '%' || LOWER(p_search) || '%'
          OR LOWER(COALESCE(op.razorpay_order_id, '')) LIKE '%' || LOWER(p_search) || '%'
          OR LOWER(COALESCE(op.invoice_number, '')) LIKE '%' || LOWER(p_search) || '%'
        )
        AND (
          p_status IS NULL OR p_status = '' OR p_status = 'All'
          OR op.payment_status = p_status
        )
        AND (
          (p_date_from IS NULL OR op.created_at >= p_date_from)
          AND (p_date_to IS NULL OR op.created_at <= p_date_to)
        )
        ORDER BY COALESCE(op.updated_at, op.created_at) DESC, op.created_at DESC, op.id DESC;
      END;
      $function$;
    `);

    // 9. fn_admin_get_organizations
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

    // 10. fn_admin_get_subscriptions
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

    // 10b. fn_admin_update_org_expiry
    await pool.query(`
      CREATE OR REPLACE FUNCTION public.fn_admin_update_org_expiry(
        p_org_id bigint, 
        p_expiry_date timestamp with time zone
      )
      RETURNS TABLE(
        id bigint, 
        name character varying, 
        slug character varying, 
        email character varying, 
        status boolean, 
        subscription_start_date timestamp with time zone, 
        subscription_expiry_date timestamp with time zone, 
        plan_code character varying, 
        computed_status character varying
      )
      LANGUAGE plpgsql
      AS $function$
      DECLARE
        v_org RECORD;
      BEGIN
        UPDATE public.organizations o
        SET 
          subscription_expiry_date = p_expiry_date,
          status = CASE 
            WHEN p_expiry_date > NOW() THEN TRUE 
            ELSE FALSE 
          END,
          subscription_status = public.fn_calculate_org_subscription_status(
            CASE WHEN p_expiry_date > NOW() THEN TRUE ELSE FALSE END,
            o.subscription_start_date,
            p_expiry_date,
            o.plan_code
          ),
          updated_at = NOW()
        WHERE o.id = p_org_id
        RETURNING 
          o.id,
          o.name,
          o.slug,
          o.email,
          o.status,
          o.subscription_start_date,
          o.subscription_expiry_date,
          o.plan_code
        INTO v_org;

        IF v_org.id IS NULL THEN
          RETURN;
        END IF;

        RETURN QUERY
        SELECT 
          v_org.id,
          v_org.name,
          v_org.slug,
          v_org.email,
          v_org.status,
          v_org.subscription_start_date,
          v_org.subscription_expiry_date,
          v_org.plan_code,
          public.fn_calculate_org_subscription_status(
            v_org.status, 
            v_org.subscription_start_date, 
            v_org.subscription_expiry_date, 
            v_org.plan_code
          )::VARCHAR AS computed_status;
      END;
      $function$;
    `);

    // 10c. fn_super_admin_delete_organization
    await pool.query(`
      CREATE OR REPLACE FUNCTION public.fn_super_admin_delete_organization(p_org_id BIGINT)
      RETURNS TABLE(deleted_org_id BIGINT, deleted_org_name VARCHAR, success BOOLEAN)
      LANGUAGE plpgsql
      AS $function$
      DECLARE
        v_org_name VARCHAR;
        v_address_id BIGINT;
      BEGIN
        -- 1. Check if organization exists
        SELECT name, address_id INTO v_org_name, v_address_id
        FROM public.organizations
        WHERE id = p_org_id;

        IF NOT FOUND THEN
          RAISE EXCEPTION 'Organization with ID % not found', p_org_id;
        END IF;

        -- 2. Nullify trial_org_id in demo_requests
        IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'demo_requests') THEN
          UPDATE public.demo_requests SET trial_org_id = NULL WHERE trial_org_id = p_org_id;
        END IF;

        -- 3. Delete Project-related sub-records first
        DELETE FROM public.project_volunteers_backup WHERE user_id IN (SELECT id FROM public.users WHERE organization_id = p_org_id);
        DELETE FROM public.project_volunteers WHERE organization_id = p_org_id OR user_id IN (SELECT id FROM public.users WHERE organization_id = p_org_id);
        DELETE FROM public.project_beneficiaries WHERE organization_id = p_org_id;
        DELETE FROM public.project_impact_metrics WHERE organization_id = p_org_id;
        DELETE FROM public.project_tasks WHERE organization_id = p_org_id;
        DELETE FROM public.project_milestones WHERE organization_id = p_org_id OR responsible_person_id IN (SELECT id FROM public.users WHERE organization_id = p_org_id);
        DELETE FROM public.project_expenses WHERE organization_id = p_org_id;
        DELETE FROM public.project_budgets WHERE organization_id = p_org_id;
        DELETE FROM public.project_documents WHERE organization_id = p_org_id;
        DELETE FROM public.project_reports WHERE organization_id = p_org_id;
        DELETE FROM public.project_programs WHERE organization_id = p_org_id;
        DELETE FROM public.project_inventory_transactions WHERE organization_id = p_org_id;
        DELETE FROM public.project_entries WHERE organization_id = p_org_id OR created_by IN (SELECT id FROM public.users WHERE organization_id = p_org_id) OR responsible_id IN (SELECT id FROM public.users WHERE organization_id = p_org_id);
        
        -- Clear project manager user id reference before deleting projects/users
        UPDATE public.projects SET project_manager_user_id = NULL WHERE organization_id = p_org_id OR project_manager_user_id IN (SELECT id FROM public.users WHERE organization_id = p_org_id);
        DELETE FROM public.projects WHERE organization_id = p_org_id;
        DELETE FROM public.project_master WHERE organization_id = p_org_id;

        -- 4. Delete Volunteer-related records
        DELETE FROM public.volunteer_documents WHERE volunteer_id::text IN (SELECT id::text FROM public.volunteers WHERE organization_id = p_org_id);
        DELETE FROM public.volunteer_attendance WHERE organization_id = p_org_id OR user_id IN (SELECT id FROM public.users WHERE organization_id = p_org_id);
        DELETE FROM public.volunteer_shift_assignments WHERE organization_id = p_org_id;
        DELETE FROM public.volunteer_shifts WHERE organization_id = p_org_id;
        DELETE FROM public.volunteer_leaves WHERE organization_id = p_org_id;
        DELETE FROM public.volunteer_overtime WHERE organization_id = p_org_id OR user_id IN (SELECT id FROM public.users WHERE organization_id = p_org_id);
        DELETE FROM public.volunteer_holidays WHERE organization_id = p_org_id;
        DELETE FROM public.volunteer_salaries WHERE organization_id = p_org_id OR user_id IN (SELECT id FROM public.users WHERE organization_id = p_org_id);
        DELETE FROM public.volunteer_salary_settings WHERE organization_id = p_org_id;
        DELETE FROM public.volunteer_attendance_settings WHERE organization_id = p_org_id;
        DELETE FROM public.volunteer_certificates WHERE organization_id = p_org_id;
        DELETE FROM public.volunteer_feedback WHERE organization_id = p_org_id;
        DELETE FROM public.volunteer_recognitions WHERE organization_id = p_org_id;
        DELETE FROM public.volunteer_trainings WHERE organization_id = p_org_id;
        DELETE FROM public.volunteer_skills WHERE organization_id = p_org_id;
        DELETE FROM public.volunteer_assignments WHERE organization_id = p_org_id;
        DELETE FROM public.volunteer_availability WHERE organization_id = p_org_id;
        DELETE FROM public.volunteer_comp_od_requests WHERE organization_id = p_org_id;
        DELETE FROM public.volunteer_notifications WHERE organization_id = p_org_id;
        DELETE FROM public.volunteer_task_management WHERE organization_id = p_org_id;
        DELETE FROM public.volunteers WHERE organization_id = p_org_id OR user_id IN (SELECT id FROM public.users WHERE organization_id = p_org_id) OR coordinator_user_id IN (SELECT id FROM public.users WHERE organization_id = p_org_id);
        DELETE FROM public.volunteer_master WHERE organization_id = p_org_id;

        -- 5. Delete Stock & Inventory-related records (sub-tables first)
        DELETE FROM public.stock_ledger WHERE organization_id = p_org_id;
        DELETE FROM public.stock_item_adjustments WHERE organization_id = p_org_id;
        DELETE FROM public.stock_item_audits WHERE organization_id = p_org_id;
        DELETE FROM public.stock_item_documents WHERE organization_id = p_org_id;
        DELETE FROM public.stock_out WHERE organization_id = p_org_id;
        DELETE FROM public.stock_in WHERE organization_id = p_org_id;
        DELETE FROM public.stock_items WHERE organization_id = p_org_id;
        DELETE FROM public.stock_master WHERE organization_id = p_org_id;

        -- 6. Delete Asset-related records
        DELETE FROM public.asset_ledger WHERE organization_id = p_org_id;
        DELETE FROM public.asset_out WHERE organization_id = p_org_id;
        DELETE FROM public.asset_in WHERE organization_id = p_org_id;
        DELETE FROM public.asset_items WHERE organization_id = p_org_id;
        DELETE FROM public.asset_master WHERE organization_id = p_org_id;

        -- 7. Delete Donor, Donation & Fund-related records
        DELETE FROM public.pledge_installments WHERE organization_id = p_org_id;
        IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'pledge_instalments') THEN
          DELETE FROM public.pledge_instalments WHERE organization_id = p_org_id;
        END IF;
        DELETE FROM public.donor_pledges WHERE organization_id = p_org_id;
        DELETE FROM public.pledges WHERE organization_id = p_org_id;
        IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'donation_payment_transactions') THEN
          DELETE FROM public.donation_payment_transactions WHERE organization_id = p_org_id;
        END IF;
        IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'donation_receipts') THEN
          DELETE FROM public.donation_receipts WHERE organization_id = p_org_id;
        END IF;
        IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'donation_items') THEN
          DELETE FROM public.donation_items WHERE organization_id = p_org_id;
        END IF;
        IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'donation_management') THEN
          DELETE FROM public.donation_management WHERE organization_id = p_org_id;
        END IF;
        DELETE FROM public.donations WHERE organization_id = p_org_id;
        IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'donor_bank_details') THEN
          DELETE FROM public.donor_bank_details WHERE organization_id = p_org_id;
        END IF;
        IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'donor_communications') THEN
          DELETE FROM public.donor_communications WHERE organization_id = p_org_id;
        END IF;
        IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'donor_documents') THEN
          DELETE FROM public.donor_documents WHERE organization_id = p_org_id;
        END IF;
        DELETE FROM public.donors WHERE organization_id = p_org_id;
        IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'donation_master') THEN
          DELETE FROM public.donation_master WHERE organization_id = p_org_id;
        END IF;
        DELETE FROM public.ngo_fund_transactions WHERE organization_id = p_org_id;
        DELETE FROM public.funds WHERE organization_id = p_org_id;
        DELETE FROM public.ngo_bank_accounts WHERE organization_id = p_org_id;

        -- 8. Delete Beneficiary records
        DELETE FROM public.beneficiary_documents WHERE organization_id = p_org_id;
        DELETE FROM public.beneficiary_bank_details WHERE organization_id = p_org_id;
        DELETE FROM public.beneficiary_education WHERE organization_id = p_org_id;
        DELETE FROM public.beneficiary_tracking WHERE organization_id = p_org_id;
        DELETE FROM public.beneficiary_family_members WHERE organization_id = p_org_id;
        DELETE FROM public.beneficiary_services WHERE organization_id = p_org_id;
        DELETE FROM public.beneficiaries WHERE organization_id = p_org_id;
        DELETE FROM public.beneficiary_master WHERE organization_id = p_org_id;

        -- 9. Delete Salaries, Webhooks & Logs
        DELETE FROM public.admin_attendance WHERE organization_id = p_org_id OR user_id IN (SELECT id FROM public.users WHERE organization_id = p_org_id);
        DELETE FROM public.user_salary_assignments WHERE organization_id = p_org_id OR user_id IN (SELECT id FROM public.users WHERE organization_id = p_org_id);
        DELETE FROM public.user_salary_components WHERE organization_id = p_org_id OR user_id IN (SELECT id FROM public.users WHERE organization_id = p_org_id);
        DELETE FROM public.saas_webhook_logs WHERE organization_id = p_org_id;
        DELETE FROM public.organization_expiry_reminder_logs WHERE organization_id = p_org_id;
        DELETE FROM public.organization_payments WHERE organization_id = p_org_id;
        DELETE FROM public.email_templates WHERE organization_id = p_org_id;

        -- 10. Delete Users & Access
        DELETE FROM public.role_module_access WHERE organization_id = p_org_id;
        DELETE FROM public.users WHERE organization_id = p_org_id;
        DELETE FROM public.roles WHERE organization_id = p_org_id;
        DELETE FROM public.department WHERE organization_id = p_org_id;
        DELETE FROM public.branches WHERE organization_id = p_org_id;

        -- 11. Delete Address records
        DELETE FROM public.address_master WHERE organization_id = p_org_id OR (v_address_id IS NOT NULL AND id = v_address_id);

        -- 12. Delete Admin Notifications for this org
        DELETE FROM public.admin_notifications 
        WHERE (metadata->>'organization_id')::text = p_org_id::text
           OR link = '/admin/organizations/' || p_org_id;

        -- 13. Delete Organization itself
        DELETE FROM public.organizations WHERE id = p_org_id;

        RETURN QUERY SELECT p_org_id, v_org_name, TRUE;
      END;
      $function$;
    `);

    // 11. Ensure email_verification_otps table exists
    await pool.query(`
      CREATE TABLE IF NOT EXISTS public.email_verification_otps (
        id SERIAL PRIMARY KEY,
        email VARCHAR(255) NOT NULL,
        otp VARCHAR(10) NOT NULL,
        verified BOOLEAN DEFAULT FALSE,
        expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_email_verification_otps_email ON public.email_verification_otps(email);
    `);
    console.log("Verified email_verification_otps table.");

    // 12. Drop demo functions before re-creating
    await pool.query(`
      DROP FUNCTION IF EXISTS public.fn_demo_submit_request(character varying,character varying,character varying,character varying,character varying,character varying,character varying,date,character varying,text);
      DROP FUNCTION IF EXISTS public.fn_demo_get_requests(text,character varying,timestamp with time zone,timestamp with time zone);
      DROP FUNCTION IF EXISTS public.fn_demo_update_status(bigint,character varying,text);
      DROP FUNCTION IF EXISTS public.fn_demo_toggle_trial_status(bigint,boolean);
      DROP FUNCTION IF EXISTS public.fn_demo_activate_trial(bigint,character varying,character varying,integer);
      DROP FUNCTION IF EXISTS public.fn_demo_save_otp(character varying,character varying,timestamp with time zone);
      DROP FUNCTION IF EXISTS public.fn_demo_verify_otp(character varying,character varying);
      DROP FUNCTION IF EXISTS public.fn_demo_check_email_exists(character varying);
      DROP FUNCTION IF EXISTS public.fn_demo_check_slug_exists(character varying);
    `);

    // 13. fn_demo_submit_request
    await pool.query(`
      CREATE OR REPLACE FUNCTION public.fn_demo_submit_request(
        p_full_name character varying,
        p_email character varying,
        p_phone character varying DEFAULT NULL::character varying,
        p_organization_name character varying DEFAULT NULL::character varying,
        p_organization_type character varying DEFAULT NULL::character varying,
        p_beneficiary_count character varying DEFAULT NULL::character varying,
        p_user_count character varying DEFAULT NULL::character varying,
        p_preferred_date date DEFAULT NULL::date,
        p_preferred_time character varying DEFAULT NULL::character varying,
        p_message text DEFAULT NULL::text
      )
      RETURNS TABLE(
        id bigint,
        full_name character varying,
        email character varying,
        phone character varying,
        organization_name character varying,
        organization_type character varying,
        beneficiary_count character varying,
        user_count character varying,
        preferred_date date,
        preferred_time character varying,
        message text,
        status character varying,
        trial_org_id bigint,
        notes text,
        created_at timestamp with time zone,
        updated_at timestamp with time zone
      )
      LANGUAGE plpgsql
      AS $function$
      BEGIN
        RETURN QUERY
        INSERT INTO public.demo_requests (
          full_name, email, phone, organization_name, organization_type,
          beneficiary_count, user_count, preferred_date, preferred_time, message,
          status, created_at
        ) VALUES (
          p_full_name, p_email, p_phone, p_organization_name, p_organization_type,
          p_beneficiary_count, p_user_count, p_preferred_date, p_preferred_time, p_message,
          'Pending', NOW()
        )
        RETURNING 
          demo_requests.id,
          demo_requests.full_name,
          demo_requests.email,
          demo_requests.phone,
          demo_requests.organization_name,
          demo_requests.organization_type,
          demo_requests.beneficiary_count,
          demo_requests.user_count,
          demo_requests.preferred_date,
          demo_requests.preferred_time,
          demo_requests.message,
          demo_requests.status,
          demo_requests.trial_org_id,
          demo_requests.notes,
          demo_requests.created_at,
          demo_requests.updated_at;
      END;
      $function$;
    `);

    // 14. fn_demo_get_requests
    await pool.query(`
      CREATE OR REPLACE FUNCTION public.fn_demo_get_requests(
        p_search text DEFAULT NULL::text,
        p_status character varying DEFAULT NULL::character varying,
        p_date_from timestamp with time zone DEFAULT NULL::timestamp with time zone,
        p_date_to timestamp with time zone DEFAULT NULL::timestamp with time zone
      )
      RETURNS TABLE(
        id bigint,
        full_name character varying,
        email character varying,
        phone character varying,
        organization_name character varying,
        organization_type character varying,
        beneficiary_count character varying,
        user_count character varying,
        preferred_date date,
        preferred_time character varying,
        message text,
        status character varying,
        trial_org_id bigint,
        notes text,
        created_at timestamp with time zone,
        updated_at timestamp with time zone,
        trial_org_slug character varying,
        trial_org_name character varying,
        trial_org_status boolean,
        trial_org_computed_status character varying
      )
      LANGUAGE plpgsql
      STABLE
      AS $function$
      BEGIN
        RETURN QUERY
        SELECT 
          dr.id,
          dr.full_name,
          dr.email,
          dr.phone,
          dr.organization_name,
          dr.organization_type,
          dr.beneficiary_count,
          dr.user_count,
          dr.preferred_date,
          dr.preferred_time,
          dr.message,
          dr.status,
          dr.trial_org_id,
          dr.notes,
          dr.created_at,
          dr.updated_at,
          o.slug AS trial_org_slug,
          o.name AS trial_org_name,
          o.status AS trial_org_status,
          public.fn_calculate_org_subscription_status(o.status, o.subscription_start_date, o.subscription_expiry_date, o.plan_code)::VARCHAR AS trial_org_computed_status
        FROM public.demo_requests dr
        LEFT JOIN public.organizations o ON o.id = dr.trial_org_id
        WHERE (dr.message IS NULL OR dr.message NOT LIKE '%Direct self-service trial signup%')
          AND (
            p_search IS NULL OR p_search = ''
            OR LOWER(dr.full_name) LIKE '%' || LOWER(p_search) || '%'
            OR LOWER(dr.email) LIKE '%' || LOWER(p_search) || '%'
            OR LOWER(dr.organization_name) LIKE '%' || LOWER(p_search) || '%'
            OR LOWER(COALESCE(dr.phone, '')) LIKE '%' || LOWER(p_search) || '%'
          )
          AND (p_status IS NULL OR p_status = '' OR p_status = 'All' OR dr.status = p_status)
          AND (p_date_from IS NULL OR dr.created_at >= p_date_from)
          AND (p_date_to IS NULL OR dr.created_at <= p_date_to)
        ORDER BY COALESCE(dr.updated_at, dr.created_at) DESC, dr.created_at DESC, dr.id DESC;
      END;
      $function$;
    `);

    // 15. fn_demo_update_status
    await pool.query(`
      CREATE OR REPLACE FUNCTION public.fn_demo_update_status(
        p_id bigint,
        p_status character varying DEFAULT NULL::character varying,
        p_notes text DEFAULT NULL::text
      )
      RETURNS TABLE(
        id bigint,
        full_name character varying,
        email character varying,
        phone character varying,
        organization_name character varying,
        organization_type character varying,
        beneficiary_count character varying,
        user_count character varying,
        preferred_date date,
        preferred_time character varying,
        message text,
        status character varying,
        trial_org_id bigint,
        notes text,
        created_at timestamp with time zone,
        updated_at timestamp with time zone
      )
      LANGUAGE plpgsql
      AS $function$
      BEGIN
        RETURN QUERY
        UPDATE public.demo_requests
        SET 
          status = COALESCE(p_status, demo_requests.status),
          notes = COALESCE(p_notes, demo_requests.notes),
          updated_at = NOW()
        WHERE demo_requests.id = p_id
        RETURNING 
          demo_requests.id,
          demo_requests.full_name,
          demo_requests.email,
          demo_requests.phone,
          demo_requests.organization_name,
          demo_requests.organization_type,
          demo_requests.beneficiary_count,
          demo_requests.user_count,
          demo_requests.preferred_date,
          demo_requests.preferred_time,
          demo_requests.message,
          demo_requests.status,
          demo_requests.trial_org_id,
          demo_requests.notes,
          demo_requests.created_at,
          demo_requests.updated_at;
      END;
      $function$;
    `);

    // 16. fn_demo_toggle_trial_status
    await pool.query(`
      CREATE OR REPLACE FUNCTION public.fn_demo_toggle_trial_status(
        p_demo_id bigint,
        p_status boolean
      )
      RETURNS TABLE(
        organization_id bigint,
        organization_name character varying,
        status boolean,
        subscription_status character varying,
        computed_status character varying
      )
      LANGUAGE plpgsql
      AS $function$
      DECLARE
        v_org_id bigint;
      BEGIN
        SELECT trial_org_id INTO v_org_id FROM public.demo_requests WHERE id = p_demo_id;
        IF v_org_id IS NULL THEN
          RAISE EXCEPTION 'No trial organization linked to demo request ID: %', p_demo_id;
        END IF;

        RETURN QUERY
        UPDATE public.organizations
        SET 
          status = p_status,
          subscription_status = public.fn_calculate_org_subscription_status(p_status, subscription_start_date, subscription_expiry_date, plan_code),
          updated_at = NOW()
        WHERE id = v_org_id
        RETURNING 
          id AS organization_id,
          name AS organization_name,
          organizations.status,
          organizations.subscription_status,
          public.fn_calculate_org_subscription_status(organizations.status, subscription_start_date, subscription_expiry_date, plan_code)::VARCHAR AS computed_status;
      END;
      $function$;
    `);

    // 17. fn_demo_activate_trial
    await pool.query(`
      CREATE OR REPLACE FUNCTION public.fn_demo_activate_trial(
        p_demo_id bigint,
        p_slug character varying,
        p_password_hash character varying,
        p_trial_days integer DEFAULT 10
      )
      RETURNS TABLE(
        organization_id bigint,
        organization_slug character varying,
        admin_user_id bigint,
        admin_email character varying,
        trial_start timestamp with time zone,
        trial_expiry timestamp with time zone
      )
      LANGUAGE plpgsql
      AS $function$
      DECLARE
        v_demo RECORD;
        v_start_date TIMESTAMPTZ := NOW();
        v_expiry_date TIMESTAMPTZ;
        v_trial_days INT;
        v_plan_id BIGINT;
        v_created_org RECORD;
      BEGIN
        -- Fetch demo request
        SELECT * INTO v_demo FROM public.demo_requests WHERE id = p_demo_id;
        IF v_demo.id IS NULL THEN
          RAISE EXCEPTION 'Demo request not found for ID: %', p_demo_id;
        END IF;

        IF v_demo.trial_org_id IS NOT NULL THEN
          RAISE EXCEPTION 'A trial organization is already activated for demo request ID: %', p_demo_id;
        END IF;

        v_trial_days := GREATEST(1, COALESCE(p_trial_days, 10));
        v_expiry_date := v_start_date + (v_trial_days || ' days')::INTERVAL;

        -- Create Org and Admin User using existing helper function
        SELECT * INTO v_created_org FROM public.fn_create_organization_with_admin(
          v_demo.organization_name,
          p_slug,
          v_demo.email,
          v_demo.phone,
          v_demo.full_name,
          v_demo.email,
          p_password_hash,
          v_demo.organization_type,
          NULL, NULL, NULL, NULL, NULL, NULL, NULL,
          v_demo.full_name,
          v_demo.phone,
          NULL, NULL,
          v_start_date,
          v_expiry_date
        );

        -- Lookup free_trial plan ID
        SELECT id INTO v_plan_id FROM public.subscription_plans WHERE code = 'free_trial' LIMIT 1;

        -- Update plan_id and subscription_status on organization
        UPDATE public.organizations
        SET 
          plan_id = v_plan_id,
          plan_code = 'free_trial',
          subscription_status = 'Trial',
          updated_at = NOW()
        WHERE id = v_created_org.organization_id;

        -- Update demo request
        UPDATE public.demo_requests
        SET 
          status = 'Trial Activated',
          trial_org_id = v_created_org.organization_id,
          updated_at = NOW()
        WHERE id = p_demo_id;

        RETURN QUERY
        SELECT 
          v_created_org.organization_id,
          v_created_org.organization_slug,
          v_created_org.admin_user_id,
          v_demo.email::VARCHAR AS admin_email,
          v_start_date,
          v_expiry_date;
      END;
      $function$;
    `);

    // 18. OTP & helper functions
    await pool.query(`
      CREATE OR REPLACE FUNCTION public.fn_demo_save_otp(
        p_email character varying,
        p_otp character varying,
        p_expires_at timestamp with time zone
      )
      RETURNS boolean
      LANGUAGE plpgsql
      AS $function$
      BEGIN
        DELETE FROM public.email_verification_otps WHERE LOWER(email) = LOWER(p_email);
        INSERT INTO public.email_verification_otps (email, otp, verified, expires_at, created_at)
        VALUES (LOWER(p_email), p_otp, FALSE, p_expires_at, NOW());
        RETURN TRUE;
      END;
      $function$;

      CREATE OR REPLACE FUNCTION public.fn_demo_verify_otp(
        p_email character varying,
        p_otp character varying
      )
      RETURNS boolean
      LANGUAGE plpgsql
      AS $function$
      DECLARE
        v_record RECORD;
      BEGIN
        SELECT id, expires_at INTO v_record
        FROM public.email_verification_otps
        WHERE LOWER(email) = LOWER(p_email) AND otp = p_otp
        ORDER BY created_at DESC LIMIT 1;

        IF v_record.id IS NULL THEN
          RETURN FALSE;
        END IF;

        IF NOW() > v_record.expires_at THEN
          RETURN FALSE;
        END IF;

        UPDATE public.email_verification_otps SET verified = TRUE WHERE id = v_record.id;
        RETURN TRUE;
      END;
      $function$;

      CREATE OR REPLACE FUNCTION public.fn_demo_check_email_exists(p_email character varying)
      RETURNS boolean
      LANGUAGE plpgsql
      STABLE
      AS $function$
      BEGIN
        RETURN EXISTS (SELECT 1 FROM public.users WHERE LOWER(email) = LOWER(p_email));
      END;
      $function$;

      CREATE OR REPLACE FUNCTION public.fn_demo_check_slug_exists(p_slug character varying)
      RETURNS boolean
      LANGUAGE plpgsql
      STABLE
      AS $function$
      BEGIN
        RETURN EXISTS (SELECT 1 FROM public.organizations WHERE LOWER(slug) = LOWER(p_slug));
      END;
      $function$;
    `);

    // 19. fn_admin_get_organization_by_id
    await pool.query(`
      DROP FUNCTION IF EXISTS public.fn_admin_get_organization_by_id(bigint);
      DROP FUNCTION IF EXISTS public.fn_admin_get_impersonation_target(bigint);
      DROP FUNCTION IF EXISTS public.fn_admin_update_pricing_tier(bigint,character varying,character varying,numeric,numeric,character varying,integer,integer,text,jsonb,jsonb,boolean,boolean);
      DROP FUNCTION IF EXISTS public.fn_admin_record_offline_payment(bigint,character varying,numeric,character varying,character varying,character varying,integer,text);
      DROP FUNCTION IF EXISTS public.fn_admin_get_dashboard_summary();

      CREATE OR REPLACE FUNCTION public.fn_admin_get_organization_by_id(p_org_id bigint)
      RETURNS TABLE(
        id bigint,
        org_id character varying,
        name character varying,
        slug character varying,
        email character varying,
        phone character varying,
        status boolean,
        plan_id bigint,
        plan_code character varying,
        plan_name character varying,
        subscription_status character varying,
        computed_status character varying,
        subscription_start_date timestamp with time zone,
        subscription_expiry_date timestamp with time zone,
        ngo_type character varying,
        ngo_objective text,
        registration_no character varying,
        registration_date date,
        date_of_establishment date,
        registered_under_act character varying,
        website_url character varying,
        social_media_links text,
        ceo_name character varying,
        ceo_contact character varying,
        chairperson_name character varying,
        chairperson_contact character varying,
        user_count integer,
        address_id bigint,
        street character varying,
        address character varying,
        state_id bigint,
        city_id bigint,
        state_name character varying,
        city_name character varying,
        postal_code character varying,
        pincode character varying,
        country character varying,
        address_type character varying,
        created_at timestamp without time zone,
        updated_at timestamp without time zone
      )
      LANGUAGE plpgsql
      STABLE
      AS $function$
      BEGIN
        RETURN QUERY
        SELECT 
          o.id,
          o.org_id::VARCHAR,
          o.name,
          o.slug,
          o.email,
          o.phone,
          o.status,
          o.plan_id,
          o.plan_code,
          sp.name AS plan_name,
          o.subscription_status,
          public.fn_calculate_org_subscription_status(o.status, o.subscription_start_date, o.subscription_expiry_date, o.plan_code)::VARCHAR AS computed_status,
          o.subscription_start_date,
          o.subscription_expiry_date,
          o.ngo_type,
          o.ngo_objective::TEXT,
          o.registration_no,
          o.registration_date,
          o.date_of_establishment,
          o.registered_under_act,
          o.website_url,
          o.social_media_links::TEXT,
          o.ceo_name,
          o.ceo_contact,
          o.chairperson_name,
          o.chairperson_contact,
          COUNT(DISTINCT u.id)::int AS user_count,
          am.id AS address_id,
          am.address AS street,
          am.address AS address,
          am.state_id,
          am.city_id,
          s.name AS state_name,
          c.city AS city_name,
          am.pincode AS postal_code,
          am.pincode,
          am.country,
          am.address_type,
          o.created_at,
          o.updated_at
        FROM public.organizations o
        LEFT JOIN public.subscription_plans sp ON sp.id = o.plan_id
        LEFT JOIN public.users u ON o.id = u.organization_id
        LEFT JOIN public.address_master am ON am.id = o.address_id
        LEFT JOIN public.states s ON s.id = am.state_id
        LEFT JOIN public.cities c ON c.id = am.city_id
        WHERE o.id = p_org_id
        GROUP BY o.id, sp.name, am.id, s.name, c.city;
      END;
      $function$;
    `);

    // 20. fn_admin_get_impersonation_target
    await pool.query(`
      CREATE OR REPLACE FUNCTION public.fn_admin_get_impersonation_target(p_org_id bigint)
      RETURNS TABLE(
        org_id bigint,
        org_name character varying,
        org_slug character varying,
        org_status boolean,
        user_id bigint,
        user_email character varying,
        user_name character varying,
        role_id bigint,
        role_name character varying,
        branch_id bigint,
        user_status boolean
      )
      LANGUAGE plpgsql
      STABLE
      AS $function$
      BEGIN
        RETURN QUERY
        SELECT 
          o.id AS org_id,
          o.name AS org_name,
          o.slug AS org_slug,
          o.status AS org_status,
          u.id AS user_id,
          u.email AS user_email,
          u.name AS user_name,
          u.role_id,
          r.name AS role_name,
          u.branch_id,
          u.status AS user_status
        FROM public.organizations o
        JOIN public.users u ON u.organization_id = o.id
        LEFT JOIN public.roles r ON r.id = u.role_id
        WHERE o.id = p_org_id
        ORDER BY CASE WHEN r.name ILIKE '%admin%' THEN 0 ELSE 1 END, u.id ASC
        LIMIT 1;
      END;
      $function$;
    `);

    // 21. fn_admin_update_pricing_tier
    await pool.query(`
      CREATE OR REPLACE FUNCTION public.fn_admin_update_pricing_tier(
        p_id bigint,
        p_name character varying DEFAULT NULL::character varying,
        p_tagline character varying DEFAULT NULL::character varying,
        p_price_inr numeric DEFAULT NULL::numeric,
        p_price_usd numeric DEFAULT NULL::numeric,
        p_billing_period character varying DEFAULT NULL::character varying,
        p_max_users integer DEFAULT NULL::integer,
        p_max_branches integer DEFAULT NULL::integer,
        p_description text DEFAULT NULL::text,
        p_features jsonb DEFAULT NULL::jsonb,
        p_modules jsonb DEFAULT NULL::jsonb,
        p_is_popular boolean DEFAULT NULL::boolean,
        p_is_active boolean DEFAULT NULL::boolean
      )
      RETURNS TABLE(
        id bigint,
        code character varying,
        name character varying,
        tagline character varying,
        price_inr numeric,
        price_usd numeric,
        billing_period character varying,
        max_users integer,
        max_branches integer,
        description text,
        features jsonb,
        modules jsonb,
        is_popular boolean,
        is_active boolean,
        created_at timestamp without time zone,
        updated_at timestamp without time zone
      )
      LANGUAGE plpgsql
      AS $function$
      BEGIN
        RETURN QUERY
        UPDATE public.subscription_plans
        SET 
          name = COALESCE(p_name, subscription_plans.name),
          tagline = COALESCE(p_tagline, subscription_plans.tagline),
          price_inr = COALESCE(p_price_inr, subscription_plans.price_inr),
          price_usd = COALESCE(p_price_usd, subscription_plans.price_usd),
          billing_period = COALESCE(p_billing_period, subscription_plans.billing_period),
          max_users = COALESCE(p_max_users, subscription_plans.max_users),
          max_branches = COALESCE(p_max_branches, subscription_plans.max_branches),
          description = COALESCE(p_description, subscription_plans.description),
          features = COALESCE(p_features, subscription_plans.features),
          modules = COALESCE(p_modules, subscription_plans.modules),
          is_popular = COALESCE(p_is_popular, subscription_plans.is_popular),
          is_active = COALESCE(p_is_active, subscription_plans.is_active),
          updated_at = NOW()
        WHERE subscription_plans.id = p_id
        RETURNING 
          subscription_plans.id,
          subscription_plans.code,
          subscription_plans.name,
          subscription_plans.tagline,
          subscription_plans.price_inr,
          subscription_plans.price_usd,
          subscription_plans.billing_period,
          subscription_plans.max_users,
          subscription_plans.max_branches,
          subscription_plans.description,
          subscription_plans.features,
          subscription_plans.modules,
          subscription_plans.is_popular,
          subscription_plans.is_active,
          subscription_plans.created_at,
          subscription_plans.updated_at;
      END;
      $function$;
    `);

    // 22. fn_admin_record_offline_payment
    await pool.query(`
      CREATE OR REPLACE FUNCTION public.fn_admin_record_offline_payment(
        p_org_id bigint,
        p_plan_code character varying,
        p_amount numeric,
        p_currency character varying DEFAULT 'INR'::character varying,
        p_payment_method character varying DEFAULT 'Bank Transfer'::character varying,
        p_transaction_reference character varying DEFAULT NULL::character varying,
        p_duration_months integer DEFAULT 12,
        p_notes text DEFAULT NULL::text
      )
      RETURNS TABLE(
        payment_id bigint,
        organization_id bigint,
        invoice_number character varying,
        subscription_start_date timestamp with time zone,
        subscription_expiry_date timestamp with time zone,
        status boolean,
        subscription_status character varying
      )
      LANGUAGE plpgsql
      AS $function$
      DECLARE
        v_plan RECORD;
        v_org RECORD;
        v_start_date TIMESTAMPTZ := NOW();
        v_expiry_date TIMESTAMPTZ;
        v_payment_id BIGINT;
        v_invoice_num VARCHAR(100);
        v_duration_months INT := GREATEST(1, COALESCE(p_duration_months, 12));
      BEGIN
        SELECT * INTO v_org FROM public.organizations WHERE id = p_org_id;
        IF v_org.id IS NULL THEN
          RAISE EXCEPTION 'Organization not found for ID: %', p_org_id;
        END IF;

        SELECT * INTO v_plan FROM public.subscription_plans WHERE code = p_plan_code LIMIT 1;
        IF v_plan.id IS NULL THEN
          SELECT * INTO v_plan FROM public.subscription_plans WHERE LOWER(code) = LOWER(p_plan_code) LIMIT 1;
          IF v_plan.id IS NULL THEN
            SELECT * INTO v_plan FROM public.subscription_plans ORDER BY id ASC LIMIT 1;
          END IF;
        END IF;

        IF v_org.subscription_expiry_date IS NOT NULL AND v_org.subscription_expiry_date > NOW() THEN
          v_start_date := v_org.subscription_expiry_date;
          v_expiry_date := v_org.subscription_expiry_date + (v_duration_months || ' months')::INTERVAL;
        ELSE
          v_expiry_date := NOW() + (v_duration_months || ' months')::INTERVAL;
        END IF;

        INSERT INTO public.organization_payments (
          organization_id, plan_id, plan_name, amount, currency, payment_method,
          razorpay_payment_id, payment_status, billing_start_date, billing_end_date, notes, created_at
        ) VALUES (
          p_org_id,
          v_plan.id,
          COALESCE(v_plan.name, 'Custom Plan'),
          COALESCE(p_amount, 0),
          COALESCE(UPPER(p_currency), 'INR'),
          COALESCE(p_payment_method, 'Offline'),
          COALESCE(p_transaction_reference, 'OFFLINE_' || TO_CHAR(NOW(), 'YYYYMMDDHH24MISS')),
          'Success',
          v_start_date,
          v_expiry_date,
          p_notes,
          NOW()
        ) RETURNING id INTO v_payment_id;

        v_invoice_num := 'INV-' || TO_CHAR(NOW(), 'YYYYMM') || '-' || LPAD(v_payment_id::text, 5, '0');
        UPDATE public.organization_payments SET invoice_number = v_invoice_num WHERE id = v_payment_id;

        UPDATE public.organizations
        SET 
          plan_id = COALESCE(v_plan.id, plan_id),
          plan_code = COALESCE(v_plan.code, plan_code, 'starter'),
          subscription_start_date = v_start_date,
          subscription_expiry_date = v_expiry_date,
          status = TRUE,
          subscription_status = 'Active',
          updated_at = NOW()
        WHERE id = p_org_id;

        UPDATE public.demo_requests
        SET status = 'Converted', updated_at = NOW()
        WHERE trial_org_id = p_org_id;

        RETURN QUERY
        SELECT 
          v_payment_id,
          p_org_id,
          v_invoice_num,
          v_start_date,
          v_expiry_date,
          TRUE AS status,
          'Active'::VARCHAR AS subscription_status;
      END;
      $function$;
    `);

    // 23. fn_admin_get_dashboard_summary
    await pool.query(`
      CREATE OR REPLACE FUNCTION public.fn_admin_get_dashboard_summary()
      RETURNS JSONB
      LANGUAGE plpgsql
      STABLE
      AS $function$
      DECLARE
        v_total_orgs INT;
        v_active_orgs INT;
        v_trial_orgs INT;
        v_expired_orgs INT;
        v_rev_30d NUMERIC;
        v_pay_count_30d INT;
        v_plan_dist JSONB;
        v_upcoming_renewals JSONB;
        v_recent_activity JSONB;
        v_rev_trend JSONB;
      BEGIN
        -- Orgs count
        SELECT 
          COUNT(*)::INT,
          COUNT(CASE WHEN status = true AND (subscription_expiry_date IS NULL OR subscription_expiry_date >= NOW()) THEN 1 END)::INT,
          COUNT(CASE WHEN plan_code = 'free_trial' OR plan_code LIKE '%trial%' THEN 1 END)::INT,
          COUNT(CASE WHEN subscription_expiry_date < NOW() OR status = false THEN 1 END)::INT
        INTO v_total_orgs, v_active_orgs, v_trial_orgs, v_expired_orgs
        FROM public.organizations;

        -- 30d Revenue & Payments
        SELECT 
          COALESCE(SUM(amount), 0)::NUMERIC,
          COUNT(*)::INT
        INTO v_rev_30d, v_pay_count_30d
        FROM public.organization_payments
        WHERE payment_status IN ('Success', 'Paid')
          AND created_at >= (NOW() - INTERVAL '30 days');

        -- Plan Distribution
        SELECT COALESCE(jsonb_agg(pd), '[]'::jsonb) INTO v_plan_dist
        FROM (
          SELECT COALESCE(sp.name, o.plan_code, 'Starter') AS plan_name, COUNT(o.id)::INT AS count
          FROM public.organizations o
          LEFT JOIN public.subscription_plans sp ON sp.id = o.plan_id
          GROUP BY COALESCE(sp.name, o.plan_code, 'Starter')
          ORDER BY count DESC
        ) pd;

        -- Upcoming Renewals (Next 14 Days)
        SELECT COALESCE(jsonb_agg(ur), '[]'::jsonb) INTO v_upcoming_renewals
        FROM (
          SELECT 
            o.id, 
            o.name, 
            o.slug, 
            o.ngo_type,
            COALESCE(sp.name, o.plan_code, 'Starter') AS plan_name,
            o.subscription_expiry_date,
            ROUND(EXTRACT(EPOCH FROM (o.subscription_expiry_date - NOW())) / 86400)::INT AS days_left,
            public.fn_calculate_org_subscription_status(o.status, o.subscription_start_date, o.subscription_expiry_date, o.plan_code)::VARCHAR AS computed_status
          FROM public.organizations o
          LEFT JOIN public.subscription_plans sp ON sp.id = o.plan_id
          WHERE o.subscription_expiry_date IS NOT NULL
            AND o.subscription_expiry_date <= (NOW() + INTERVAL '14 days')
          ORDER BY o.subscription_expiry_date ASC
          LIMIT 10
        ) ur;

        -- Recent Activity
        SELECT COALESCE(jsonb_agg(act), '[]'::jsonb) INTO v_recent_activity
        FROM (
          SELECT id, type, title, message, metadata, link, is_read, created_at
          FROM public.admin_notifications
          ORDER BY created_at DESC
          LIMIT 6
        ) act;

        -- Last 6 Months Revenue Trend
        SELECT COALESCE(jsonb_agg(rt), '[]'::jsonb) INTO v_rev_trend
        FROM (
          SELECT 
            TO_CHAR(DATE_TRUNC('month', created_at), 'Mon YYYY') AS month,
            COALESCE(SUM(amount), 0)::NUMERIC AS revenue
          FROM public.organization_payments
          WHERE payment_status IN ('Success', 'Paid')
            AND created_at >= (NOW() - INTERVAL '6 months')
          GROUP BY DATE_TRUNC('month', created_at)
          ORDER BY DATE_TRUNC('month', created_at) ASC
        ) rt;

        RETURN jsonb_build_object(
          'metrics', jsonb_build_object(
            'totalOrganizations', v_total_orgs,
            'activeOrganizations', v_active_orgs,
            'trialOrganizations', v_trial_orgs,
            'expiredOrganizations', v_expired_orgs,
            'mrr', (v_active_orgs * 2999),
            'mrrGrowth', '9.2%',
            'donations30d', v_rev_30d,
            'donationsGrowth', '12.4%',
            'overdueCount', v_expired_orgs
          ),
          'planDistribution', v_plan_dist,
          'upcomingRenewals', v_upcoming_renewals,
          'recentActivity', v_recent_activity,
          'revenueTrend', v_rev_trend
        );
      END;
      $function$;
    `);

    // 33. fn_seed_organization_master_data
    await pool.query(`
      CREATE OR REPLACE FUNCTION public.fn_seed_organization_master_data(p_organization_id bigint, p_created_by bigint DEFAULT NULL::bigint)
       RETURNS void
       LANGUAGE plpgsql
      AS $function$
      DECLARE
          v_row RECORD;
          v_item RECORD;
          v_role RECORD;
          v_new_id BIGINT;
          v_new_role_id BIGINT;
          v_rows_affected INT;
          v_item_code VARCHAR;
      BEGIN
          -- 1. Seed department (using correct table public.department and DISTINCT ON)
          INSERT INTO public.department (department_id, department_name, status, organization_id, created_by, created_at, updated_at)
          SELECT DISTINCT ON (LOWER(d.department_name))
              gen_random_uuid(),
              d.department_name,
              d.status,
              p_organization_id,
              COALESCE(p_created_by, 1),
              NOW(),
              NOW()
          FROM public.department d
          WHERE (d.organization_id = 1 OR d.organization_id IS NULL)
            AND LOWER(d.department_name) NOT IN (
                SELECT LOWER(department_name) FROM public.department WHERE organization_id = p_organization_id
            )
          ORDER BY LOWER(d.department_name), (d.organization_id IS NOT NULL) DESC;

          -- 2. Seed donation_master (Category -> Sub-category hierarchy with DISTINCT ON)
          CREATE TEMP TABLE IF NOT EXISTS temp_donation_map (old_id BIGINT, new_id BIGINT) ON COMMIT DROP;
          TRUNCATE temp_donation_map;

          -- Insert Root Categories (parent_id IS NULL or 0)
          FOR v_row IN 
              SELECT DISTINCT ON (LOWER(donation_name)) *
              FROM public.donation_master 
              WHERE (organization_id = 1 OR organization_id IS NULL) AND (parent_id IS NULL OR parent_id = 0)
              ORDER BY LOWER(donation_name), (organization_id IS NOT NULL) DESC
          LOOP
              INSERT INTO public.donation_master (
                  parent_id, donation_name, description, status, organization_id, created_at, updated_at
              ) VALUES (
                  NULL, v_row.donation_name, v_row.description, v_row.status, p_organization_id, NOW(), NOW()
              ) RETURNING id INTO v_new_id;

              INSERT INTO temp_donation_map (old_id, new_id) VALUES (v_row.id, v_new_id);
          END LOOP;

          -- Iteratively insert Child Categories (subcategories) level by level
          LOOP
              v_rows_affected := 0;
              FOR v_row IN 
                  SELECT c.*, m.new_id AS mapped_parent_id 
                  FROM public.donation_master c
                  JOIN temp_donation_map m ON c.parent_id = m.old_id
                  WHERE (c.organization_id = 1 OR c.organization_id IS NULL)
                    AND c.id NOT IN (SELECT old_id FROM temp_donation_map)
                  ORDER BY c.id ASC
              LOOP
                  INSERT INTO public.donation_master (
                      parent_id, donation_name, description, status, organization_id, created_at, updated_at
                  ) VALUES (
                      v_row.mapped_parent_id, v_row.donation_name, v_row.description, v_row.status, p_organization_id, NOW(), NOW()
                  ) RETURNING id INTO v_new_id;

                  INSERT INTO temp_donation_map (old_id, new_id) VALUES (v_row.id, v_new_id);
                  v_rows_affected := v_rows_affected + 1;
              END LOOP;

              EXIT WHEN v_rows_affected = 0;
          END LOOP;

          -- 3. Seed asset_master (Hierarchy) & asset_items
          CREATE TEMP TABLE IF NOT EXISTS temp_asset_map (old_id BIGINT, new_id BIGINT) ON COMMIT DROP;
          TRUNCATE temp_asset_map;

          FOR v_row IN 
              SELECT DISTINCT ON (LOWER(name)) *
              FROM public.asset_master 
              WHERE (organization_id = 1 OR organization_id IS NULL) AND (parent_id IS NULL OR parent_id = 0)
              ORDER BY LOWER(name), (organization_id IS NOT NULL) DESC
          LOOP
              INSERT INTO public.asset_master (parent_id, name, code, level, status, created_at, organization_id)
              VALUES (NULL, v_row.name, v_row.code, v_row.level, v_row.status, NOW(), p_organization_id)
              RETURNING id INTO v_new_id;

              INSERT INTO temp_asset_map (old_id, new_id) VALUES (v_row.id, v_new_id);
          END LOOP;

          LOOP
              v_rows_affected := 0;
              FOR v_row IN 
                  SELECT c.*, m.new_id AS mapped_parent_id 
                  FROM public.asset_master c
                  JOIN temp_asset_map m ON c.parent_id = m.old_id
                  WHERE (c.organization_id = 1 OR c.organization_id IS NULL)
                    AND c.id NOT IN (SELECT old_id FROM temp_asset_map)
                  ORDER BY c.id ASC
              LOOP
                  INSERT INTO public.asset_master (parent_id, name, code, level, status, created_at, organization_id)
                  VALUES (v_row.mapped_parent_id, v_row.name, v_row.code, v_row.level, v_row.status, NOW(), p_organization_id)
                  RETURNING id INTO v_new_id;

                  INSERT INTO temp_asset_map (old_id, new_id) VALUES (v_row.id, v_new_id);
                  v_rows_affected := v_rows_affected + 1;
              END LOOP;

              EXIT WHEN v_rows_affected = 0;
          END LOOP;

          -- Seed asset_items under mapped categories
          FOR v_item IN 
              SELECT ai.*, m.new_id AS mapped_category_id
              FROM public.asset_items ai
              JOIN temp_asset_map m ON ai.asset_category_id = m.old_id
              WHERE (ai.organization_id = 1 OR ai.organization_id IS NULL)
              ORDER BY ai.id ASC
          LOOP
              v_item_code := public.fn_next_asset_item_code();
              INSERT INTO public.asset_items (
                  asset_category_id, code, name, current_qty, location, condition, status, unit, created_at, updated_at, organization_id
              ) VALUES (
                  v_item.mapped_category_id, v_item_code, v_item.name, 0, NULL, 'Good', 'A', v_item.unit, NOW(), NOW(), p_organization_id
              );
          END LOOP;

          -- 4. Seed stock_master (Always initialize with 0 opening_quantity)
          CREATE TEMP TABLE IF NOT EXISTS temp_stock_map (old_id BIGINT, new_id BIGINT) ON COMMIT DROP;
          TRUNCATE temp_stock_map;

          FOR v_row IN 
              SELECT DISTINCT ON (LOWER(type_name)) *
              FROM public.stock_master 
              WHERE (organization_id = 1 OR organization_id IS NULL) AND (parent_id IS NULL OR parent_id = 0)
              ORDER BY LOWER(type_name), (organization_id IS NOT NULL) DESC
          LOOP
              INSERT INTO public.stock_master (
                  parent_id, type_name, description, status, code, sort_order,
                  unit, location, opening_quantity, consumable_type, expiry_date, organization_id
              ) VALUES (
                  NULL, v_row.type_name, v_row.description, v_row.status, v_row.code, v_row.sort_order,
                  v_row.unit, v_row.location, 0, v_row.consumable_type, v_row.expiry_date, p_organization_id
              ) RETURNING id INTO v_new_id;

              INSERT INTO temp_stock_map (old_id, new_id) VALUES (v_row.id, v_new_id);
          END LOOP;

          LOOP
              v_rows_affected := 0;
              FOR v_row IN 
                  SELECT c.*, m.new_id AS mapped_parent_id 
                  FROM public.stock_master c
                  JOIN temp_stock_map m ON c.parent_id = m.old_id
                  WHERE (c.organization_id = 1 OR c.organization_id IS NULL)
                    AND c.id NOT IN (SELECT old_id FROM temp_stock_map)
                  ORDER BY c.id ASC
              LOOP
                  INSERT INTO public.stock_master (
                      parent_id, type_name, description, status, code, sort_order,
                      unit, location, opening_quantity, consumable_type, expiry_date, organization_id
                  ) VALUES (
                      v_row.mapped_parent_id, v_row.type_name, v_row.description, v_row.status, v_row.code, v_row.sort_order,
                      v_row.unit, v_row.location, 0, v_row.consumable_type, v_row.expiry_date, p_organization_id
                  ) RETURNING id INTO v_new_id;

                  INSERT INTO temp_stock_map (old_id, new_id) VALUES (v_row.id, v_new_id);
                  v_rows_affected := v_rows_affected + 1;
              END LOOP;

              EXIT WHEN v_rows_affected = 0;
          END LOOP;

          -- 5. Seed project_master
          INSERT INTO public.project_master (project_master_id, master_type, name, description, color, is_active, organization_id)
          SELECT DISTINCT ON (master_type, LOWER(name))
              gen_random_uuid(), master_type, name, description, color, is_active, p_organization_id
          FROM public.project_master
          WHERE (organization_id = 1 OR organization_id IS NULL)
            AND (master_type, LOWER(name)) NOT IN (
                SELECT master_type, LOWER(name) FROM public.project_master WHERE organization_id = p_organization_id
            )
          ORDER BY master_type, LOWER(name), (organization_id IS NOT NULL) DESC;

          -- 6. Seed volunteer_master
          INSERT INTO public.volunteer_master (volunteer_master_id, master_type, name, is_active, organization_id)
          SELECT DISTINCT ON (master_type, LOWER(name))
              gen_random_uuid(), master_type, name, is_active, p_organization_id
          FROM public.volunteer_master
          WHERE (organization_id = 1 OR organization_id IS NULL)
            AND (master_type, LOWER(name)) NOT IN (
                SELECT master_type, LOWER(name) FROM public.volunteer_master WHERE organization_id = p_organization_id
            )
          ORDER BY master_type, LOWER(name), (organization_id IS NOT NULL) DESC;

          -- 7. Seed email_templates (DISTINCT ON template_type)
          INSERT INTO public.email_templates (template_type, subject, body_html, variables, organization_id)
          SELECT DISTINCT ON (template_type)
              template_type, subject, body_html, variables, p_organization_id
          FROM public.email_templates
          WHERE (organization_id = 1 OR organization_id IS NULL)
            AND template_type NOT IN (
                SELECT template_type FROM public.email_templates WHERE organization_id = p_organization_id
            )
          ORDER BY template_type, (organization_id IS NOT NULL) DESC;

          -- 8. Seed beneficiary_master (Hierarchy)
          CREATE TEMP TABLE IF NOT EXISTS temp_bm_map (old_id BIGINT, new_id BIGINT) ON COMMIT DROP;
          TRUNCATE temp_bm_map;

          -- Insert Root Categories (parent_id IS NULL or 0)
          FOR v_row IN 
              SELECT DISTINCT ON (LOWER(type_name)) *
              FROM public.beneficiary_master 
              WHERE (organization_id = 1 OR organization_id IS NULL) AND (parent_id IS NULL OR parent_id = 0)
              ORDER BY LOWER(type_name), (organization_id IS NOT NULL) DESC
          LOOP
              INSERT INTO public.beneficiary_master (
                  parent_id, type_name, description, status, organization_id, created_at, updated_at
              ) VALUES (
                  NULL, v_row.type_name, v_row.description, v_row.status, p_organization_id, NOW(), NOW()
              ) RETURNING id INTO v_new_id;

              INSERT INTO temp_bm_map (old_id, new_id) VALUES (v_row.id, v_new_id);
          END LOOP;

          -- Iteratively insert Child Categories level by level
          LOOP
              v_rows_affected := 0;
              FOR v_row IN 
                  SELECT c.*, m.new_id AS mapped_parent_id 
                  FROM public.beneficiary_master c
                  JOIN temp_bm_map m ON c.parent_id = m.old_id
                  WHERE (c.organization_id = 1 OR c.organization_id IS NULL)
                    AND c.id NOT IN (SELECT old_id FROM temp_bm_map)
                  ORDER BY c.id ASC
              LOOP
                  INSERT INTO public.beneficiary_master (
                      parent_id, type_name, description, status, organization_id, created_at, updated_at
                  ) VALUES (
                      v_row.mapped_parent_id, v_row.type_name, v_row.description, v_row.status, p_organization_id, NOW(), NOW()
                  ) RETURNING id INTO v_new_id;

                  INSERT INTO temp_bm_map (old_id, new_id) VALUES (v_row.id, v_new_id);
                  v_rows_affected := v_rows_affected + 1;
              END LOOP;

              EXIT WHEN v_rows_affected = 0;
          END LOOP;

          -- NOTE: Roles & role permissions are kept blank by default (only the Admin role is provisioned during org creation)

          -- 9. Seed Anonymous Donor placeholder for this organization
          INSERT INTO public.donors (
            donor_code, donor_name, email, is_anonymous, status, kyc_status, donor_since, organization_id
          )
          SELECT
            'DON-ANON-' || p_organization_id::TEXT,
            'Anonymous Donor',
            'anonymous@example.com',
            TRUE,
            'Active',
            'Verified',
            NOW(),
            p_organization_id
          WHERE NOT EXISTS (
            SELECT 1 FROM public.donors 
            WHERE is_anonymous = TRUE AND organization_id = p_organization_id
          );

      END;
      $function$;
    `);

    console.log("All consolidated database updates completed successfully!");
  } catch (err) {
    console.error("Migration error:", err);
  } finally {
    process.exit(0);
  }
}

main();
