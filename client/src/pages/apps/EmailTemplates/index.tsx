import React, { useState, useEffect, useRef } from 'react';
import { API } from '@/config';
import { PageBreadcrumb } from '@/components';
import Select from 'react-select';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import ImageResize from 'tiptap-extension-resize-image';
import TextAlign from '@tiptap/extension-text-align';

interface EmailTemplate {
  id: number;
  template_type: string;
  subject: string;
  body_html: string;
  variables: string[];
}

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
        if (typeof result === 'string') {
          editor.chain().focus().setImage({ src: result }).run();
        }
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="flex gap-2 p-2 border-b bg-gray-50 border-gray-200 sticky top-0 z-10 flex-wrap">
      <button
        onClick={() => editor.chain().focus().toggleBold().run()}
        disabled={!editor.can().chain().focus().toggleBold().run()}
        className={`px-2 py-1 rounded text-sm ${editor.isActive('bold') ? 'bg-gray-300 font-bold' : 'bg-gray-200 hover:bg-gray-300'}`}
      >
        Bold
      </button>
      <button
        onClick={() => editor.chain().focus().toggleItalic().run()}
        disabled={!editor.can().chain().focus().toggleItalic().run()}
        className={`px-2 py-1 rounded text-sm italic ${editor.isActive('italic') ? 'bg-gray-300 font-bold' : 'bg-gray-200 hover:bg-gray-300'}`}
      >
        Italic
      </button>
      <button
        onClick={() => editor.chain().focus().toggleStrike().run()}
        disabled={!editor.can().chain().focus().toggleStrike().run()}
        className={`px-2 py-1 rounded text-sm line-through ${editor.isActive('strike') ? 'bg-gray-300 font-bold' : 'bg-gray-200 hover:bg-gray-300'}`}
      >
        Strike
      </button>
      <button
        onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
        className={`px-2 py-1 rounded text-sm ${editor.isActive('heading', { level: 1 }) ? 'bg-gray-300 font-bold' : 'bg-gray-200 hover:bg-gray-300'}`}
      >
        H1
      </button>
      <button
        onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        className={`px-2 py-1 rounded text-sm ${editor.isActive('heading', { level: 2 }) ? 'bg-gray-300 font-bold' : 'bg-gray-200 hover:bg-gray-300'}`}
      >
        H2
      </button>
      <button
        onClick={() => editor.chain().focus().toggleBulletList().run()}
        className={`px-2 py-1 rounded text-sm ${editor.isActive('bulletList') ? 'bg-gray-300 font-bold' : 'bg-gray-200 hover:bg-gray-300'}`}
      >
        Bullet List
      </button>

      <div className="w-px h-6 bg-gray-300 mx-1 self-center"></div>
      
      <button
        onClick={() => editor.chain().focus().setTextAlign('left').run()}
        className={`px-2 py-1 rounded text-sm ${editor.isActive({ textAlign: 'left' }) ? 'bg-gray-300 font-bold' : 'bg-gray-200 hover:bg-gray-300'}`}
      >
        Align Left
      </button>
      <button
        onClick={() => editor.chain().focus().setTextAlign('center').run()}
        className={`px-2 py-1 rounded text-sm ${editor.isActive({ textAlign: 'center' }) ? 'bg-gray-300 font-bold' : 'bg-gray-200 hover:bg-gray-300'}`}
      >
        Align Center
      </button>
      <button
        onClick={() => editor.chain().focus().setTextAlign('right').run()}
        className={`px-2 py-1 rounded text-sm ${editor.isActive({ textAlign: 'right' }) ? 'bg-gray-300 font-bold' : 'bg-gray-200 hover:bg-gray-300'}`}
      >
        Align Right
      </button>

      <div className="w-px h-6 bg-gray-300 mx-1 self-center"></div>

      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleImageUpload} 
        accept="image/*" 
        className="hidden" 
      />
      <button
        onClick={() => fileInputRef.current?.click()}
        className="px-2 py-1 rounded text-sm bg-blue-100 text-blue-700 hover:bg-blue-200 font-medium flex items-center gap-1"
      >
        <span>🖼</span> Insert Logo / Image
      </button>
    </div>
  );
};

const EmailTemplates = () => {
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<EmailTemplate | null>(null);
  const [subject, setSubject] = useState('');
  const [bodyHtml, setBodyHtml] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'danger', text: string } | null>(null);

  const subjectInputRef = useRef<HTMLInputElement>(null);
  const [lastFocusedField, setLastFocusedField] = useState<'subject' | 'body'>('body');

  const editor = useEditor({
    extensions: [
      StarterKit,
      ImageResize,
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
    ],
    content: bodyHtml,
    onUpdate: ({ editor }) => {
      setBodyHtml(editor.getHTML());
    },
    onFocus: () => {
      setLastFocusedField('body');
    },
    editorProps: {
      attributes: {
        class: 'prose prose-sm sm:prose max-w-none focus:outline-none min-h-[500px] p-4',
      },
    },
  });

  useEffect(() => {
    fetchTemplates();
  }, []);

  // Update tiptap editor when bodyHtml changes from template selection
  useEffect(() => {
    if (editor && selectedTemplate) {
      if (editor.getHTML() !== bodyHtml) {
        editor.commands.setContent(bodyHtml);
      }
    }
  }, [selectedTemplate?.id]);

  const fetchTemplates = async () => {
    try {
      setLoading(true);
      const response = await API.get('/email-templates');
      setTemplates(response.data);
      if (response.data.length > 0) {
        handleSelectTemplate(response.data[0]);
      }
    } catch (error) {
      console.error("Failed to fetch templates", error);
      setMessage({ type: 'danger', text: 'Failed to load email templates.' });
    } finally {
      setLoading(false);
    }
  };

  const handleSelectTemplate = (template: EmailTemplate) => {
    setSelectedTemplate(template);
    setSubject(template.subject);
    setBodyHtml(template.body_html);
    setMessage(null);
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!selectedTemplate) return;

    try {
      setSaving(true);
      setMessage(null);
      await API.put(`/email-templates/${selectedTemplate.template_type}`, {
        subject,
        body_html: bodyHtml
      });
      setMessage({ type: 'success', text: 'Template updated successfully!' });
      
      setTemplates(templates.map(t => 
        t.id === selectedTemplate.id 
          ? { ...t, subject, body_html: bodyHtml } 
          : t
      ));
    } catch (error) {
      console.error("Failed to save template", error);
      setMessage({ type: 'danger', text: 'Failed to save template.' });
    } finally {
      setSaving(false);
    }
  };

  const insertVariable = (variable: string) => {
    if (lastFocusedField === 'subject' && subjectInputRef.current) {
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
      'name': 'Manju Arya',
      'role': 'Volunteer',
      'email': 'manjuarya616@gmail.com',
      'password_section': '<p style="margin: 10px 0; font-size: 16px; color: #111827;"><strong>Temporary password:</strong> M@nju123</p>',
      'security_warning': '<p style="color: #a8271e; font-size: 16px; margin-bottom: 25px;"><span style="font-size: 16px;">⚠️</span> For your security, please change this password immediately after your first login.</p>'
    };

    if (selectedTemplate) {
      selectedTemplate.variables.forEach(v => {
        const key = v.replace(/[{}]/g, '');
        const regex = new RegExp(v, 'g');
        html = html.replace(regex, dummyData[key] || `[${key}]`);
      });
    }

    const baseLayout = `
<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 8px; overflow: hidden; background-color: #ffffff;">
  <div style="background-color: #3b7c55; padding: 25px; text-align: center;">
    <h1 style="color: white; margin: 0; font-size: 26px; font-weight: bold;">iMorse NGO</h1>
  </div>
  <div style="padding: 30px;">
    {{email_content}}
    <div style="margin: 30px 0;">
      <a href="#" style="background-color: #3b7c55; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">Log in to dashboard</a>
    </div>
  </div>
</div>
    `;
    
    return baseLayout.replace('{{email_content}}', html);
  };

  const templateOptions = templates.map(t => ({
    value: t.id,
    label: t.template_type.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '),
    template: t
  }));

  const currentOption = templateOptions.find(opt => opt.value === selectedTemplate?.id) || null;

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <>
      <PageBreadcrumb title="Email Templates" name="Email Templates" breadCrumbItems={["Settings", "Email Configuration", "Email Templates"]} />
      
      <div className="flex justify-between items-center mb-6 mt-4">
        <div>
          <h1 className="text-xl font-bold text-gray-800 flex items-center gap-2">
            <span className="text-primary">⚙</span> Email Templates
          </h1>
          <p className="text-sm text-gray-500">Select a template, edit it visually, and preview with sample data.</p>
        </div>
        <button 
          onClick={handleSave}
          disabled={saving || !selectedTemplate}
          className="btn btn-primary flex items-center gap-2"
        >
          <span>💾</span> {saving ? 'Saving...' : 'Save Template'}
        </button>
      </div>

      {message && (
        <div className={`p-4 mb-4 text-sm rounded-lg ${message.type === 'success' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}`}>
          {message.text}
        </div>
      )}

      {/* Top Section */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Template</label>
            <Select 
              value={currentOption}
              options={templateOptions}
              onChange={(option) => option && handleSelectTemplate(option.template)}
              className="react-select"
              classNamePrefix="react-select"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Template Name</label>
            <input 
              type="text" 
              className="form-input w-full rounded-md border-gray-300 shadow-sm bg-gray-50 cursor-not-allowed p-2 border"
              value={currentOption?.label || ''}
              disabled
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Subject</label>
          <input 
            ref={subjectInputRef}
            type="text" 
            className="form-input w-full rounded-md border-gray-300 shadow-sm focus:border-primary focus:ring-primary p-2 border"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            onFocus={() => setLastFocusedField('subject')}
          />
        </div>
      </div>

      {/* Split Pane */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Editor Pane */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 flex flex-col h-[700px]">
          <div className="p-4 border-b border-gray-200 bg-gray-50/50">
            <h3 className="text-sm font-bold text-gray-600 mb-2 uppercase tracking-wider">Insert Dynamic Value</h3>
            <div className="flex flex-wrap gap-2 mb-2">
              {selectedTemplate?.variables.map(v => (
                <button
                  key={v}
                  onClick={() => insertVariable(v)}
                  className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700 hover:bg-blue-100 transition-colors"
                >
                  {v.replace(/[{}]/g, '').replace(/_/g, ' ')}
                </button>
              ))}
            </div>
            <p className="text-xs text-blue-600/80 flex items-center gap-1">
              <span>✏</span> Click anywhere in the email below to edit text. Use the chips above to insert dynamic values.
            </p>
          </div>
          <div className="flex-grow flex flex-col overflow-hidden relative">
            <MenuBar editor={editor} />
            <div className="flex-grow overflow-y-auto">
              <EditorContent editor={editor} className="min-h-full" />
            </div>
          </div>
        </div>

        {/* Preview Pane */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 flex flex-col h-[700px]">
          <div className="p-4 border-b border-gray-200 bg-gray-50/50 flex justify-between items-center">
            <h3 className="text-sm font-bold text-gray-600 uppercase tracking-wider flex items-center gap-2">
              <span className="text-primary">◎</span> Preview with Sample Data
            </h3>
            <button 
              onClick={() => {
                const h = selectedTemplate?.body_html || '';
                setBodyHtml(h);
                if (editor) editor.commands.setContent(h);
              }}
              className="text-xs text-gray-500 hover:text-gray-800 flex items-center gap-1"
            >
              <span>↺</span> Revert to Saved
            </button>
          </div>
          
          <div className="p-4 border-b border-gray-100">
            <p className="text-sm"><span className="font-semibold text-gray-600">SUBJECT:</span> {subject}</p>
          </div>

          <div className="px-4 py-2 bg-yellow-50/50 text-xs text-yellow-800 border-b border-yellow-100 flex gap-4 overflow-x-auto whitespace-nowrap">
            <span className="font-semibold">Sample data:</span>
            <span>Customer: Jane Doe</span>
            <span>Email: jane.doe@company.com</span>
            <span>Role: Volunteer</span>
            <span>Password: Temp@12345</span>
          </div>

          <div className="flex-grow p-0 overflow-y-auto bg-gray-100 flex justify-center pt-8 pb-8">
            <div 
              className="w-full max-w-2xl bg-white shadow-sm"
              dangerouslySetInnerHTML={{ __html: getPreviewHtml() }}
            />
          </div>
        </div>
      </div>
    </>
  );
};

export default EmailTemplates;
