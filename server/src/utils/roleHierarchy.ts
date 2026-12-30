import { Pool } from "pg";

/**
 * Returns an array of role IDs that are descendants of the given roleId
 * (including the given roleId itself).
 * It uses a recursive CTE to traverse the parent_role_id relationships.
 */
export async function getDescendantRoleIds(pool: Pool, roleId: number): Promise<number[]> {
  const query = `
    WITH RECURSIVE role_tree AS (
      SELECT id FROM public.roles WHERE id = $1
      UNION ALL
      SELECT r.id FROM public.roles r
      INNER JOIN role_tree rt ON r.parent_role_id = rt.id
    )
    SELECT id FROM role_tree;
  `;
  const result = await pool.query(query, [roleId]);
  return result.rows.map(row => Number(row.id));
}
