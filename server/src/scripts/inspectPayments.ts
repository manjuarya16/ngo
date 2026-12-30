import pool from "../db/db";

async function main() {
  try {
    const res = await pool.query(`SELECT * FROM public.fn_admin_get_payments(NULL, NULL, NULL, NULL, NULL) LIMIT 3`);
    console.log("fn_admin_get_payments columns:", Object.keys(res.rows[0] || {}));
    console.log("Sample row:", res.rows[0]);

    // Check saas_webhook_logs
    const whRes = await pool.query(`SELECT * FROM public.saas_webhook_logs LIMIT 1`);
    console.log("saas_webhook_logs check:", whRes.rows);
  } catch (e) {
    console.error(e);
  } finally {
    process.exit(0);
  }
}

main();




