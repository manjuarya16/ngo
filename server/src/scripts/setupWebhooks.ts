import pool from "../db/db";

async function main() {
  try {
    await pool.query(`
      CREATE OR REPLACE FUNCTION public.fn_get_project_fund_transactions_by_project(p_project_id uuid, p_org_id bigint DEFAULT NULL::bigint)
      RETURNS TABLE(
        id bigint,
        txn_date date,
        party_name character varying,
        reference_no character varying,
        description text,
        txn_type character varying,
        fund_source character varying,
        payment_mode character varying,
        amount_in numeric,
        amount_out numeric,
        amount numeric,
        running_balance numeric,
        status character varying,
        created_at timestamp without time zone,
        project_id uuid,
        organization_id bigint
      )
      LANGUAGE sql
      STABLE
      AS $function$
        WITH all_txns AS (
          -- 1. Monetary Donations with payment transaction rows
          SELECT
            d.id AS raw_id,
            COALESCE(dpt.transaction_date, d.donation_date)::date AS txn_date,
            dr.donor_name::character varying AS party_name,
            COALESCE(NULLIF(dpt.donation_no, ''), d.donation_no)::character varying AS reference_no,
            'Monetary Donation'::text AS description,
            'IN'::character varying AS txn_type,
            'Donation'::character varying AS fund_source,
            COALESCE(dm_pm.donation_name, d.payment_method, 'Cash')::character varying AS payment_mode,
            COALESCE(dpt.amount, 0)::numeric AS amount_in,
            0::numeric AS amount_out,
            COALESCE(dpt.amount, 0)::numeric AS amount,
            COALESCE(dm_st.donation_name, d.status, 'Received')::character varying AS status,
            COALESCE(dpt.created_at, d.created_at)::timestamp AS created_at,
            d.restricted_project_id AS project_id,
            d.organization_id
          FROM public.donations d
          JOIN public.donors dr ON dr.id = d.donor_id
          JOIN public.donation_payment_transactions dpt ON dpt.donation_id = d.id
          LEFT JOIN public.donation_master dm_pm ON dm_pm.id = d.payment_method_id
          LEFT JOIN public.donation_master dm_st ON dm_st.id = dpt.payment_status_id
          WHERE d.restricted_project_id = p_project_id
            AND COALESCE(dpt.amount, 0) > 0
            AND (p_org_id IS NULL OR d.organization_id = p_org_id)

          UNION ALL

          -- 2. Monetary Donations without payment transaction rows
          SELECT
            d.id AS raw_id,
            d.donation_date::date AS txn_date,
            dr.donor_name::character varying AS party_name,
            d.donation_no::character varying AS reference_no,
            'Monetary Donation'::text AS description,
            'IN'::character varying AS txn_type,
            'Donation'::character varying AS fund_source,
            COALESCE(dm_pm.donation_name, d.payment_method, 'Cash')::character varying AS payment_mode,
            COALESCE(d.amount, 0)::numeric AS amount_in,
            0::numeric AS amount_out,
            COALESCE(d.amount, 0)::numeric AS amount,
            COALESCE(d.status, 'Received')::character varying AS status,
            d.created_at::timestamp AS created_at,
            d.restricted_project_id AS project_id,
            d.organization_id
          FROM public.donations d
          JOIN public.donors dr ON dr.id = d.donor_id
          LEFT JOIN public.donation_master dm_pm ON dm_pm.id = d.payment_method_id
          WHERE d.restricted_project_id = p_project_id
            AND COALESCE(d.amount, 0) > 0
            AND (p_org_id IS NULL OR d.organization_id = p_org_id)
            AND NOT EXISTS (
              SELECT 1 FROM public.donation_payment_transactions sub_dpt WHERE sub_dpt.donation_id = d.id
            )

          UNION ALL

          -- 3. Project Expenses for this project (excluding purely non-monetary stock/asset internal items)
          SELECT
            (900000000 + COALESCE(pe.id, 1))::bigint AS raw_id,
            pe.expense_date::date AS txn_date,
            COALESCE(NULLIF(pe.paid_to, ''), NULLIF(pe.approved_by, ''), 'Project Expense')::character varying AS party_name,
            COALESCE(NULLIF(pe.invoice_no, ''), ('EXP-' || SUBSTRING(pe.expense_id::text, 1, 8)))::character varying AS reference_no,
            COALESCE(NULLIF(TRIM(CONCAT_WS(' - ', pe.expense_category, pe.description)), ''), 'Project Expense')::text AS description,
            'OUT'::character varying AS txn_type,
            COALESCE(pe.fund_source, 'Project Reserved Fund')::character varying AS fund_source,
            COALESCE(pe.payment_mode, 'Cash')::character varying AS payment_mode,
            0::numeric AS amount_in,
            COALESCE(pe.amount, 0)::numeric AS amount_out,
            COALESCE(pe.amount, 0)::numeric AS amount,
            'Paid'::character varying AS status,
            pe.created_at::timestamp AS created_at,
            pe.project_id,
            COALESCE(pe.organization_id, p_org_id) AS organization_id
          FROM public.project_expenses pe
          WHERE pe.project_id = p_project_id
            AND (pe.payment_mode IS NULL OR pe.payment_mode NOT IN ('Stock', 'Asset'))
            AND (p_org_id IS NULL OR pe.organization_id = p_org_id OR pe.organization_id IS NULL)
        ),
        ordered AS (
          SELECT
            t.*,
            ROW_NUMBER() OVER (ORDER BY t.txn_date ASC, t.created_at ASC, t.raw_id ASC) AS seq,
            SUM(CASE WHEN t.txn_type = 'IN' THEN t.amount_in ELSE -t.amount_out END)
              OVER (ORDER BY t.txn_date ASC, t.created_at ASC, t.raw_id ASC)::numeric AS running_balance
          FROM all_txns t
        )
        SELECT
          raw_id AS id,
          txn_date,
          party_name,
          reference_no,
          description,
          txn_type,
          fund_source,
          payment_mode,
          amount_in,
          amount_out,
          amount,
          running_balance,
          status,
          created_at,
          project_id,
          organization_id
        FROM ordered
        ORDER BY txn_date DESC, created_at DESC, raw_id DESC;
      $function$;
    `);

    const projId = '870ae0a5-d7dd-4b8e-bea4-3c1aaa0db4a0';
    const txns = await pool.query(`SELECT * FROM public.fn_get_project_fund_transactions_by_project($1::uuid, 76)`, [projId]);
    console.log('=== fn_get_project_fund_transactions_by_project results ===');
    console.table(txns.rows);

    process.exit(0);
  } catch (err) {
    console.error("Error:", err);
  } finally {
    process.exit(0);
  }
}

main();
