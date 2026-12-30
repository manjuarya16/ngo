import pool from "../db/db";

export interface EmailTemplate {
  id: number;
  template_type: string;
  subject: string;
  body_html: string;
  variables: string[];
}

export class EmailTemplateService {
  public static async getAllTemplates(): Promise<EmailTemplate[]> {
    const result = await pool.query(
      "SELECT id, template_type, subject, body_html, variables FROM email_templates ORDER BY id ASC"
    );
    return result.rows;
  }

  public static async getTemplateByType(type: string): Promise<EmailTemplate | null> {
    const result = await pool.query(
      "SELECT id, template_type, subject, body_html, variables FROM email_templates WHERE template_type = $1",
      [type]
    );
    return result.rows.length ? result.rows[0] : null;
  }

  public static async updateTemplate(type: string, subject: string, body_html: string): Promise<EmailTemplate | null> {
    const result = await pool.query(
      `UPDATE email_templates 
       SET subject = $1, body_html = $2, updated_at = CURRENT_TIMESTAMP
       WHERE template_type = $3
       RETURNING id, template_type, subject, body_html, variables`,
      [subject, body_html, type]
    );
    return result.rows.length ? result.rows[0] : null;
  }
}
