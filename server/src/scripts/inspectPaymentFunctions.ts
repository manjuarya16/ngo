import pool from "../db/db";

async function main() {
  try {
    console.log("Checking dashboard metrics functions in PostgreSQL...");

    const f1 = await pool.query(`
      SELECT proname, pg_get_functiondef(oid) as def 
      FROM pg_proc 
      WHERE proname IN ('fn_get_active_staff_count', 'fn_get_today_attendance_counts', 'fn_get_monthly_attendance_trend')
    `);
    for (const r of f1.rows) {
      console.log(`=== Function ${r.proname} ===\n`, r.def);
    }

    // Test with org 1 and org 2
    console.log("Testing with Org 1...");
    const s1 = await pool.query(`SELECT public.fn_get_active_staff_count(1) AS staff_count`);
    const c1 = await pool.query(`SELECT * FROM public.fn_get_today_attendance_counts(CURRENT_DATE, 1)`);
    const t1 = await pool.query(`SELECT * FROM public.fn_get_monthly_attendance_trend(1)`);
    console.log("Org 1 staff count:", s1.rows);
    console.log("Org 1 today counts:", c1.rows);
    console.log("Org 1 monthly trend:", t1.rows);

    // Test with org 1 (which has paid 2026-07)
    const org1 = await pool.query(`SELECT * FROM public.fn_get_latest_paid_salary_month(1)`);
    console.log("Org 1 latest paid:", org1.rows);

    // Test with org 999 (which has no paid salaries)
    const org999 = await pool.query(`SELECT * FROM public.fn_get_latest_paid_salary_month(999)`);
    console.log("Org 999 latest paid:", org999.rows);

    // Test without args
    const orgNull = await pool.query(`SELECT * FROM public.fn_get_latest_paid_salary_month()`);
    console.log("Global latest paid:", orgNull.rows);
  } catch (e) {
    console.error(e);
  } finally {
    process.exit(0);
  }
}

main();
