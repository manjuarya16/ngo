import React, { useState, useEffect, useRef } from "react";
import adminApi from "../../lib/adminApi";
import { PageBreadcrumb } from "../../components";
import Select from "react-select";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import ImageResize from "tiptap-extension-resize-image";
import TextAlign from "@tiptap/extension-text-align";
import Swal from "sweetalert2";

interface EmailTemplate {
  id: number;
  template_type: string;
  subject: string;
  body_html: string;
  variables: string[];
}

const TEMPLATE_DISPLAY_NAMES: Record<string, { label: string; description: string }> = {
  trial_activation: {
    label: "Free Trial Activation",
    description: "Sent to organization admin when a free trial is activated with subdomain login credentials.",
  },
  welcome_organization: {
    label: "Organization Portal Provisioned",
    description: "Sent when an organization is subscribed to a paid plan with subdomain access link.",
  },
  demo_received: {
    label: "Demo Request Confirmation",
    description: "Sent to prospective NGO leads after submitting the public Book a Demo form.",
  },
  welcome_user: {
    label: "Welcome User / Staff",
    description: "Sent when new administrators or staff users are created.",
  },
  donor_welcome: {
    label: "Donor Welcome",
    description: "Sent to newly registered donors welcoming them to the NGO portal.",
  },
  donation_thankyou: {
    label: "Donation Receipt & Thank You",
    description: "Sent upon receipt of monetary or in-kind donations with 80G/FCRA info.",
  },
  birthday_wishes: {
    label: "Birthday Greetings",
    description: "Sent automatically to donors and volunteers on their birthdays.",
  },
};

const MenuBar = ({ editor }: { editor: any }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!editor) {
    return null;
  }

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result;
        if (typeof result === "string") {
          editor.chain().focus().setImage({ src: result }).run();
        }
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="flex gap-2 p-2 border-b bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 sticky top-0 z-10 flex-wrap items-center">
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleBold().run()}
        disabled={!editor.can().chain().focus().toggleBold().run()}
        className={`px-2.5 py-1 rounded text-xs font-semibold ${
          editor.isActive("bold")
            ? "bg-primary text-white"
            : "bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 border border-gray-300 dark:border-gray-600 hover:bg-gray-100"
        }`}
      >
        Bold
      </button>
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleItalic().run()}
        disabled={!editor.can().chain().focus().toggleItalic().run()}
        className={`px-2.5 py-1 rounded text-xs italic ${
          editor.isActive("italic")
            ? "bg-primary text-white"
            : "bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 border border-gray-300 dark:border-gray-600 hover:bg-gray-100"
        }`}
      >
        Italic
      </button>
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleStrike().run()}
        disabled={!editor.can().chain().focus().toggleStrike().run()}
        className={`px-2.5 py-1 rounded text-xs line-through ${
          editor.isActive("strike")
            ? "bg-primary text-white"
            : "bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 border border-gray-300 dark:border-gray-600 hover:bg-gray-100"
        }`}
      >
        Strike
      </button>
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
        className={`px-2.5 py-1 rounded text-xs ${
          editor.isActive("heading", { level: 1 })
            ? "bg-primary text-white"
            : "bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 border border-gray-300 dark:border-gray-600 hover:bg-gray-100"
        }`}
      >
        H1
      </button>
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        className={`px-2.5 py-1 rounded text-xs ${
          editor.isActive("heading", { level: 2 })
            ? "bg-primary text-white"
            : "bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 border border-gray-300 dark:border-gray-600 hover:bg-gray-100"
        }`}
      >
        H2
      </button>
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleBulletList().run()}
        className={`px-2.5 py-1 rounded text-xs ${
          editor.isActive("bulletList")
            ? "bg-primary text-white"
            : "bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 border border-gray-300 dark:border-gray-600 hover:bg-gray-100"
        }`}
      >
        Bullet List
      </button>

      <div className="w-px h-5 bg-gray-300 dark:bg-gray-600 mx-1 self-center"></div>

      <button
        type="button"
        onClick={() => editor.chain().focus().setTextAlign("left").run()}
        className={`px-2.5 py-1 rounded text-xs ${
          editor.isActive({ textAlign: "left" })
            ? "bg-primary text-white"
            : "bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 border border-gray-300 dark:border-gray-600 hover:bg-gray-100"
        }`}
      >
        Left
      </button>
      <button
        type="button"
        onClick={() => editor.chain().focus().setTextAlign("center").run()}
        className={`px-2.5 py-1 rounded text-xs ${
          editor.isActive({ textAlign: "center" })
            ? "bg-primary text-white"
            : "bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 border border-gray-300 dark:border-gray-600 hover:bg-gray-100"
        }`}
      >
        Center
      </button>
      <button
        type="button"
        onClick={() => editor.chain().focus().setTextAlign("right").run()}
        className={`px-2.5 py-1 rounded text-xs ${
          editor.isActive({ textAlign: "right" })
            ? "bg-primary text-white"
            : "bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 border border-gray-300 dark:border-gray-600 hover:bg-gray-100"
        }`}
      >
        Right
      </button>

      <div className="w-px h-5 bg-gray-300 dark:bg-gray-600 mx-1 self-center"></div>

      <input
        type="file"
        ref={fileInputRef}
        onChange={handleImageUpload}
        accept="image/*"
        className="hidden"
      />
      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        className="px-2.5 py-1 rounded text-xs bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-900/30 dark:border-indigo-700 dark:text-indigo-300 font-medium flex items-center gap-1"
      >
        <span>🖼</span> Insert Image / Logo
      </button>
    </div>
  );
};

const SuperAdminEmailTemplates = () => {
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<EmailTemplate | null>(null);
  const [subject, setSubject] = useState("");
  const [bodyHtml, setBodyHtml] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const subjectInputRef = useRef<HTMLInputElement>(null);
  const [lastFocusedField, setLastFocusedField] = useState<"subject" | "body">("body");

  const editor = useEditor({
    extensions: [
      StarterKit,
      ImageResize,
      TextAlign.configure({
        types: ["heading", "paragraph"],
      }),
    ],
    content: bodyHtml,
    onUpdate: ({ editor }) => {
      setBodyHtml(editor.getHTML());
    },
    onFocus: () => {
      setLastFocusedField("body");
    },
    editorProps: {
      attributes: {
        class:
          "prose prose-sm sm:prose max-w-none focus:outline-none min-h-[420px] p-4 text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-800",
      },
    },
  });

  const fetchTemplates = async () => {
    try {
      setLoading(true);
      const response = await adminApi.get("/admin/email-templates");
      const list: EmailTemplate[] = response.data || [];
      setTemplates(list);
      if (list.length > 0) {
        handleSelectTemplate(list[0]);
      }
    } catch (error) {
      console.error("Failed to fetch super admin templates", error);
      Swal.fire("Error", "Failed to load email templates", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTemplates();
  }, []);

  useEffect(() => {
    if (editor && selectedTemplate) {
      if (editor.getHTML() !== bodyHtml) {
        editor.commands.setContent(bodyHtml);
      }
    }
  }, [selectedTemplate?.template_type]);

  const handleSelectTemplate = (template: EmailTemplate) => {
    setSelectedTemplate(template);
    setSubject(template.subject);
    setBodyHtml(template.body_html);
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!selectedTemplate) return;

    try {
      setSaving(true);
      await adminApi.put(`/admin/email-templates/${selectedTemplate.template_type}`, {
        subject,
        body_html: bodyHtml,
      });

      Swal.fire({
        title: "Template Saved! 🎉",
        text: `The ${
          TEMPLATE_DISPLAY_NAMES[selectedTemplate.template_type]?.label ||
          selectedTemplate.template_type
        } template was updated successfully.`,
        icon: "success",
        timer: 2000,
      });

      setTemplates(
        templates.map((t) =>
          t.template_type === selectedTemplate.template_type
            ? { ...t, subject, body_html: bodyHtml }
            : t
        )
      );
    } catch (error: any) {
      console.error("Failed to save template", error);
      Swal.fire("Error", error.response?.data?.error || "Failed to save email template", "error");
    } finally {
      setSaving(false);
    }
  };

  const insertVariable = (variable: string) => {
    if (lastFocusedField === "subject" && subjectInputRef.current) {
      const start = subjectInputRef.current.selectionStart || 0;
      const end = subjectInputRef.current.selectionEnd || 0;
      const newText = subject.substring(0, start) + variable + subject.substring(end);
      setSubject(newText);
      setTimeout(() => {
        subjectInputRef.current?.focus();
        subjectInputRef.current?.setSelectionRange(start + variable.length, start + variable.length);
      }, 0);
    } else if (editor) {
      editor.chain().focus().insertContent(variable).run();
    }
  };

  const getPreviewHtml = () => {
    let html = bodyHtml;
    const dummyData: Record<string, string> = {
      organization_name: "Ram Charity Foundation",
      admin_name: "Ram Sharma",
      subdomain_slug: "ram-charity",
      admin_email: "ram@charity.org",
      password: "Password@123",
      trial_days: "10",
      expiry_date: "Sep 17, 2026",
      plan_name: "Starter Plan",
      preferred_date: "Sep 12, 2026",
      preferred_time: "Morning (10 AM - 1 PM)",
      name: "Ram Sharma",
      role: "Administrator",
      email: "ram@charity.org",
      password_section:
        '<p style="margin: 10px 0; font-size: 14px; color: #111827;"><strong>Temporary password:</strong> Password@123</p>',
      security_warning:
        '<p style="color: #a8271e; font-size: 13px; margin-bottom: 20px;">⚠️ For your security, please change this password immediately after your first login.</p>',
      donor_name: "Rahul Verma",
      amount: "₹10,000",
      donation_number: "DON-98214",
      donation_date: "Sep 7, 2026",
      receipt_number: "RCPT-2026-004",
      receipt_date: "Sep 7, 2026",
      receipt_amount: "₹10,000",
      pan_number: "ABCDE1234F",
      is_80g: "Yes - 80G Tax Exempt",
      is_fcra: "Not Applicable",
      purpose: "General Education Fund",
      dashboard_url: "http://ram-charity.localhost:5173/auth/login",
    };

    if (selectedTemplate) {
      selectedTemplate.variables.forEach((v) => {
        const key = v.replace(/[{}]/g, "");
        const regex = new RegExp(v, "g");
        html = html.replace(regex, dummyData[key] || `[${key}]`);
      });
    }

    const previewSubject = (() => {
      let s = subject;
      if (selectedTemplate) {
        selectedTemplate.variables.forEach((v) => {
          const key = v.replace(/[{}]/g, "");
          const regex = new RegExp(v, "g");
          s = s.replace(regex, dummyData[key] || `[${key}]`);
        });
      }
      return s;
    })();

    return `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; background-color: #ffffff; box-shadow: 0 4px 10px rgba(0,0,0,0.05);">
        <div style="background: linear-gradient(135deg, #4f46e5 0%, #3b82f6 100%); padding: 24px; text-align: center; color: white;">
          <h2 style="color: white; margin: 0; font-size: 20px; font-weight: bold;">NGO Management Platform</h2>
          <p style="margin: 4px 0 0; font-size: 13px; color: #e0e7ff;">${previewSubject}</p>
        </div>
        <div style="padding: 24px; color: #334155; font-size: 14px; line-height: 1.6;">
          ${html}
          <div style="margin: 28px 0 16px; text-align: center;">
            <a href="http://ram-charity.localhost:5173/auth/login" target="_blank" style="background-color: #4f46e5; color: white; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; display: inline-block;">
              Access Subdomain Portal &rarr;
            </a>
          </div>
        </div>
        <div style="background: #f8fafc; padding: 12px; text-align: center; font-size: 11px; color: #94a3b8; border-top: 1px solid #e2e8f0;">
          &copy; ${new Date().getFullYear()} NGO Management Platform. All rights reserved.
        </div>
      </div>
    `;
  };

  const templateOptions = templates.map((t) => ({
    value: t.template_type,
    label: TEMPLATE_DISPLAY_NAMES[t.template_type]?.label || t.template_type,
    template: t,
  }));

  return (
    <>
      <PageBreadcrumb
        title="Email Templates"
        name="Email Templates"
        breadCrumbItems={["Super Admin", "Email Templates"]}
      />

      <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
        <div>
          <h4 className="text-slate-900 dark:text-slate-200 text-xl font-semibold">
            Global Email Templates Management
          </h4>
          <p className="text-sm text-gray-500 mt-1">
            Customize automated notification emails for Free Trials, Organization Provisioning, and Demo Bookings.
          </p>
        </div>

        <button
          type="button"
          onClick={() => handleSave()}
          disabled={saving || !selectedTemplate}
          className="btn bg-primary text-white text-sm px-5 py-2.5 rounded-lg flex items-center gap-2 font-semibold shadow-md hover:bg-primary-600 disabled:opacity-50 transition-all"
        >
          {saving ? (
            <>
              <i className="mgc_loading_line animate-spin text-base"></i> Saving...
            </>
          ) : (
            <>
              <i className="mgc_check_line text-base"></i> Save Template Changes
            </>
          )}
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center items-center p-16 card">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary"></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Editor Column */}
          <div className="lg:col-span-7 flex flex-col gap-6">
            <div className="card p-5 space-y-4">
              {/* Template Selector */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                  Select Email Event Template
                </label>
                <Select
                  options={templateOptions}
                  value={
                    selectedTemplate
                      ? {
                          value: selectedTemplate.template_type,
                          label:
                            TEMPLATE_DISPLAY_NAMES[selectedTemplate.template_type]?.label ||
                            selectedTemplate.template_type,
                        }
                      : null
                  }
                  onChange={(option: any) => {
                    if (option?.template) {
                      handleSelectTemplate(option.template);
                    }
                  }}
                  className="react-select text-sm"
                  classNamePrefix="react-select"
                />
                {selectedTemplate && (
                  <p className="text-xs text-gray-500 mt-1.5">
                    {TEMPLATE_DISPLAY_NAMES[selectedTemplate.template_type]?.description}
                  </p>
                )}
              </div>

              {/* Subject Input */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                  Email Subject Line
                </label>
                <input
                  ref={subjectInputRef}
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  onFocus={() => setLastFocusedField("subject")}
                  className="form-input text-sm font-medium w-full"
                  placeholder="Subject line..."
                />
              </div>

              {/* Dynamic Variables Chips */}
              {selectedTemplate && selectedTemplate.variables.length > 0 && (
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                    Click to Insert Dynamic Placeholder Tags:
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedTemplate.variables.map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => insertVariable(v)}
                        className="px-2.5 py-1 text-xs font-mono font-semibold rounded-md bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-900/30 dark:border-indigo-700 dark:text-indigo-300 transition"
                        title="Click to insert into Subject or Body"
                      >
                        + {v}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Rich Text Editor */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                  Email Body Content
                </label>
                <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden shadow-inner">
                  <MenuBar editor={editor} />
                  <EditorContent editor={editor} />
                </div>
              </div>
            </div>
          </div>

          {/* Live Preview Column */}
          <div className="lg:col-span-5">
            <div className="card sticky top-6">
              <div className="card-header border-b border-gray-200 dark:border-gray-700 pb-3 flex justify-between items-center">
                <h5 className="card-title text-slate-800 dark:text-slate-200 text-sm font-bold flex items-center gap-1.5">
                  <i className="mgc_eye_line text-primary"></i> Live Client Email Preview
                </h5>
                <span className="text-xs px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-semibold">
                  Sample Render
                </span>
              </div>
              <div className="p-4 bg-gray-100 dark:bg-gray-900/50 rounded-b-xl overflow-y-auto max-h-[720px]">
                <div dangerouslySetInnerHTML={{ __html: getPreviewHtml() }} />
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default SuperAdminEmailTemplates;
