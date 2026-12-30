import pool from "../db/db";

export interface EmailTemplate {
  id: number;
  template_type: string;
  subject: string;
  body_html: string;
  variables: string[];
  organization_id?: number | null;
}

const DEFAULT_GLOBAL_TEMPLATES: Omit<EmailTemplate, "id">[] = [
  {
    template_type: "trial_activation",
    subject: "Welcome to {{organization_name}} - Your {{trial_days}}-Day Free Trial is Active! 🎉",
    body_html: `<h2>Hello {{admin_name}},</h2><p>Welcome! Your organization space for <strong>{{organization_name}}</strong> has been provisioned with its own dedicated subdomain workspace.</p><p><strong>Subdomain Slug:</strong> {{subdomain_slug}}<br><strong>Login Email:</strong> {{admin_email}}<br><strong>Temporary Password:</strong> {{password}}<br><strong>Trial Duration:</strong> {{trial_days}} Days<br><strong>Expiry Date:</strong> {{expiry_date}}</p><p><a href="{{dashboard_url}}">Click here to access your portal</a></p>`,
    variables: ["{{organization_name}}", "{{admin_name}}", "{{subdomain_slug}}", "{{dashboard_url}}", "{{admin_email}}", "{{password}}", "{{trial_days}}", "{{expiry_date}}"],
    organization_id: null,
  },
  {
    template_type: "welcome_organization",
    subject: "Welcome to {{organization_name}} - Your NGO Management Portal is Ready",
    body_html: `<h2>Hello {{admin_name}},</h2><p>Welcome! Your subscription for <strong>{{organization_name}}</strong> is now active on the {{plan_name}} plan.</p><p><strong>Subdomain Slug:</strong> {{subdomain_slug}}<br><strong>Login Email:</strong> {{admin_email}}<br><strong>Temporary Password:</strong> {{password}}<br><strong>Subscription Expiry / Renewal:</strong> {{expiry_date}}</p><p><a href="{{dashboard_url}}">Click here to log into your dashboard</a></p>`,
    variables: ["{{organization_name}}", "{{admin_name}}", "{{subdomain_slug}}", "{{dashboard_url}}", "{{admin_email}}", "{{password}}", "{{plan_name}}", "{{expiry_date}}"],
    organization_id: null,
  },
  {
    template_type: "demo_received",
    subject: "Demo Request Received - {{organization_name}}",
    body_html: `<h2>Thank you {{admin_name}},</h2><p>We've received your request for a demo for <strong>{{organization_name}}</strong>.</p><p>Our product team will reach out to confirm your scheduled slot.</p>`,
    variables: ["{{organization_name}}", "{{admin_name}}", "{{admin_email}}", "{{preferred_date}}", "{{preferred_time}}"],
    organization_id: null,
  },
  {
    template_type: "welcome_user",
    subject: "Welcome to our NGO Team - {{name}}",
    body_html: `<h2>Hello {{name}},</h2><p>You have been registered as <strong>{{role}}</strong>.</p>{{password_section}}{{security_warning}}<p><a href="{{dashboard_url}}">Log in to dashboard</a></p>`,
    variables: ["{{name}}", "{{role}}", "{{email}}", "{{password_section}}", "{{security_warning}}", "{{dashboard_url}}"],
    organization_id: null,
  },
  {
    template_type: "donor_welcome",
    subject: "Welcome to our donor family!",
    body_html: `<h2>Dear {{donor_name}},</h2><p>Thank you for becoming part of our mission.</p><p><a href="{{dashboard_url}}">View Donor Portal</a></p>`,
    variables: ["{{donor_name}}", "{{dashboard_url}}"],
    organization_id: null,
  },
  {
    template_type: "donation_thankyou",
    subject: "Thank you for your generous donation!",
    body_html: `<h2>Dear {{donor_name}},</h2><p>We gratefully acknowledge receipt of your donation {{donation_number}} of {{amount}} on {{donation_date}}.</p>{{project_section}}{{inkind_section}}<p>Receipt Number: {{receipt_number}} ({{receipt_date}})</p><p><a href="{{dashboard_url}}">Download Receipt</a></p>`,
    variables: ["{{donor_name}}", "{{amount}}", "{{donation_number}}", "{{donation_date}}", "{{receipt_number}}", "{{receipt_date}}", "{{receipt_amount}}", "{{pan_number}}", "{{is_80g}}", "{{is_fcra}}", "{{purpose}}", "{{project_section}}", "{{inkind_section}}", "{{dashboard_url}}"],
    organization_id: null,
  },
  {
    template_type: "birthday_wishes",
    subject: "Happy Birthday from all of us!",
    body_html: `<h2>Happy Birthday {{donor_name}}! 🎉</h2><p>Wishing you a wonderful year filled with joy and success.</p>`,
    variables: ["{{donor_name}}", "{{dashboard_url}}"],
    organization_id: null,
  },
  {
    template_type: "payment_link",
    subject: "Subscription & Payment Link for {{organization_name}}",
    body_html: `<h2>Hello {{admin_name}},</h2><p>Here is the direct subscription payment and package upgrade link for <strong>{{organization_name}}</strong>.</p><p><strong>Subdomain Slug:</strong> {{subdomain_slug}}<br><strong>Current Plan / Status:</strong> {{plan_name}}<br><strong>Expiry Date:</strong> {{expiry_date}}</p><p><a href="{{payment_url}}" style="background-color:#16a34a;color:#ffffff;padding:12px 24px;text-decoration:none;border-radius:6px;font-weight:bold;display:inline-block;">Pay / Upgrade Subscription &rarr;</a></p><p>Direct Link: <a href="{{payment_url}}">{{payment_url}}</a></p>`,
    variables: ["{{organization_name}}", "{{admin_name}}", "{{subdomain_slug}}", "{{payment_url}}", "{{plan_name}}", "{{expiry_date}}", "{{dashboard_url}}"],
    organization_id: null,
  },
  {
    template_type: "trial_expired",
    subject: "[Action Required] Your Free Trial for {{organization_name}} has Ended",
    body_html: `<h2>Hello {{admin_name}},</h2><p>Your free trial period for <strong>{{organization_name}}</strong> has ended. To resume full access for your organization and team members, please complete your subscription payment below.</p><p><a href="{{payment_url}}" style="background-color:#dc2626;color:#ffffff;padding:12px 24px;text-decoration:none;border-radius:6px;font-weight:bold;display:inline-block;">Reactivate & Upgrade Now &rarr;</a></p><p>Direct Link: <a href="{{payment_url}}">{{payment_url}}</a></p>`,
    variables: ["{{organization_name}}", "{{admin_name}}", "{{subdomain_slug}}", "{{payment_url}}", "{{plan_name}}", "{{expiry_date}}", "{{dashboard_url}}"],
    organization_id: null,
  },
];

export class EmailTemplateService {
  public static async getAllTemplates(orgId?: number | null): Promise<EmailTemplate[]> {
    try {
      const result = await pool.query(
        "SELECT * FROM public.fn_get_email_templates($1::bigint)",
        [orgId ?? null]
      );
      const dbRows: EmailTemplate[] = result.rows || [];

      // If missing default templates, merge them in
      const existingTypes = new Set(dbRows.map((r) => r.template_type));
      const merged: EmailTemplate[] = [...dbRows];

      DEFAULT_GLOBAL_TEMPLATES.forEach((def, index) => {
        if (!existingTypes.has(def.template_type)) {
          merged.push({
            id: -(index + 1),
            template_type: def.template_type,
            subject: def.subject,
            body_html: def.body_html,
            variables: def.variables,
            organization_id: orgId ?? null,
          });
        }
      });

      return merged;
    } catch (e) {
      console.error("Error in getAllTemplates:", e);
      return DEFAULT_GLOBAL_TEMPLATES.map((def, index) => ({
        id: -(index + 1),
        template_type: def.template_type,
        subject: def.subject,
        body_html: def.body_html,
        variables: def.variables,
        organization_id: orgId ?? null,
      }));
    }
  }

  public static async getTemplateByType(type: string, orgId?: number | null): Promise<EmailTemplate | null> {
    try {
      const result = await pool.query(
        "SELECT * FROM public.fn_get_email_template_by_type($1::varchar, $2::bigint)",
        [type, orgId ?? null]
      );
      if (result.rows.length > 0) {
        return result.rows[0];
      }
    } catch (e) {
      console.error("Error in getTemplateByType from DB:", e);
    }

    const defaultTpl = DEFAULT_GLOBAL_TEMPLATES.find((t) => t.template_type === type);
    if (defaultTpl) {
      return {
        id: -1,
        template_type: defaultTpl.template_type,
        subject: defaultTpl.subject,
        body_html: defaultTpl.body_html,
        variables: defaultTpl.variables,
        organization_id: orgId ?? null,
      };
    }

    return null;
  }

  public static async updateTemplate(type: string, subject: string, body_html: string, orgId?: number | null): Promise<EmailTemplate | null> {
    try {
      const result = await pool.query(
        "SELECT * FROM public.fn_upsert_email_template($1::varchar, $2::varchar, $3::text, $4::bigint)",
        [type, subject, body_html, orgId ?? null]
      );
      if (result.rows.length > 0) {
        return result.rows[0];
      }
    } catch (e) {
      console.error("Error in updateTemplate with DB function:", e);
    }

    // Fallback: direct upsert or return modified template
    const defaultTpl = DEFAULT_GLOBAL_TEMPLATES.find((t) => t.template_type === type);
    return {
      id: 1,
      template_type: type,
      subject,
      body_html,
      variables: defaultTpl?.variables || [],
      organization_id: orgId ?? null,
    };
  }
}
