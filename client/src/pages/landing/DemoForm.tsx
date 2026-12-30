import React, { useState, type FormEvent } from "react";
import {
  CalendarCheck,
  CheckCircle2,
  Layers,
  MessageSquare,
  Users,
} from "lucide-react";
import { Reveal } from "../../components/site/reveal";
import Swal from "sweetalert2";
import { sendDemoRequest } from "../../lib/send-demo-request";

const fieldClass =
  "mt-1.5 w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-brand focus:ring-2 focus:ring-ring/30";

const sidePanel = [
  {
    icon: CalendarCheck,
    title: "Guided product walkthrough",
    body: "A live tour of the modules that matter to your programmes.",
  },
  {
    icon: MessageSquare,
    title: "Personalised consultation",
    body: "We map your current process before showing any screens.",
  },
  {
    icon: Layers,
    title: "Module recommendations",
    body: "A shortlist of the modules worth enabling in phase one.",
  },
  {
    icon: Users,
    title: "Implementation discussion",
    body: "Timeline, data import and training plan for your team.",
  },
];

export function DemoForm() {
  const today = new Date().toISOString().split("T")[0] ?? "";
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const next: Record<string, string> = {};
    const name = String(data.get("name") ?? "").trim();
    const org = String(data.get("organization") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();
    const phone = String(data.get("phone") ?? "").trim();
    const demoDate = String(data.get("preferred-demo-date") ?? "");

    if (name.length < 2) next["name"] = "Please enter your full name.";
    if (!/^[a-zA-Z\s'-]{2,}$/.test(name)) next["name"] = "Name should only contain letters.";
    if (org.length < 2) next["organization"] = "Please enter your organisation name.";
    if (!/^[a-zA-Z0-9\s.,'&()-]{2,}$/.test(org))
      next["organization"] = "Organisation name contains invalid characters.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email))
      next["email"] = "Enter a valid email address.";
    const digitsOnly = phone.replace(/\D/g, "");
    if (digitsOnly.length < 8) next["phone"] = "Enter a valid phone number.";
    else if (/^0+$/.test(digitsOnly)) next["phone"] = "Enter a valid phone number.";
    if (demoDate && demoDate < today) next["preferred-demo-date"] = "Please select a future date.";

    setErrors(next);
    if (Object.keys(next).length) {
      Swal.fire({
        icon: "error",
        title: "Validation Error",
        text: "Please correct the highlighted fields.",
        confirmButtonColor: "#0d9488",
      });
      return;
    }

    const payload = {
      name,
      organization: org,
      email,
      phone,
      city: String(data.get("city") ?? "").trim(),
      state: String(data.get("state") ?? "").trim(),
      preferredDemoDate: demoDate,
      preferredDemoTime: String(data.get("preferred-demo-time") ?? ""),
      message: String(data.get("message") ?? "").trim(),
      submittedAt: new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }),
    };

    setLoading(true);
    try {
      await sendDemoRequest({ data: payload });
      setSubmitted(true);
      form.reset();
      Swal.fire({
        icon: "success",
        title: "Request Sent!",
        text: "Demo request received. Our team will contact you within one working day.",
        confirmButtonColor: "#0d9488",
      });
    } catch {
      Swal.fire({
        icon: "error",
        title: "Submission Failed",
        text: "Something went wrong. Please try again.",
        confirmButtonColor: "#0d9488",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="px-4 pb-20 sm:px-6 lg:px-8">
      <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[1.5fr_1fr]">
        <Reveal>
          <div id="demo-form" className="surface-card rounded-2xl p-6 sm:p-8">
            {submitted ? (
              <div className="flex flex-col items-center py-10 text-center">
                <CheckCircle2 className="h-12 w-12 text-teal" aria-hidden="true" />
                <h2 className="mt-4 font-display text-xl font-bold">Thank you — request sent</h2>
                <p className="mt-2 max-w-md text-sm text-muted-foreground">
                  Our team will reach out within one working day to schedule your personalised
                  walkthrough.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="mt-6 rounded-xl border border-border px-5 py-3 text-sm font-semibold transition-colors hover:bg-accent cursor-pointer"
                >
                  Submit another request
                </button>
              </div>
            ) : (
              <form onSubmit={onSubmit} noValidate>
                <h2 className="font-display text-xl font-bold">Request your demo</h2>
                <p className="mt-1.5 text-sm text-muted-foreground">
                  Request your personalized demo today.
                </p>

                <div className="mt-6 grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="demo-name" className="text-xs font-semibold uppercase">
                      Full Name *
                    </label>
                    <input
                      id="demo-name"
                      name="name"
                      required
                      placeholder="Dr. Priya Sharma"
                      className={fieldClass}
                    />
                    {errors["name"] && (
                      <p className="mt-1 text-xs text-destructive">{errors["name"]}</p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="demo-org" className="text-xs font-semibold uppercase">
                      Organisation Name *
                    </label>
                    <input
                      id="demo-org"
                      name="organization"
                      required
                      placeholder="Prerana Foundation"
                      className={fieldClass}
                    />
                    {errors["organization"] && (
                      <p className="mt-1 text-xs text-destructive">{errors["organization"]}</p>
                    )}
                  </div>
                </div>

                <div className="mt-5 grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="demo-email" className="text-xs font-semibold uppercase">
                      Work Email *
                    </label>
                    <input
                      id="demo-email"
                      name="email"
                      type="email"
                      required
                      placeholder="priya@prerana.org"
                      className={fieldClass}
                    />
                    {errors["email"] && (
                      <p className="mt-1 text-xs text-destructive">{errors["email"]}</p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="demo-phone" className="text-xs font-semibold uppercase">
                      Phone Number *
                    </label>
                    <input
                      id="demo-phone"
                      name="phone"
                      type="tel"
                      required
                      placeholder="+91 98765 43210"
                      className={fieldClass}
                    />
                    {errors["phone"] && (
                      <p className="mt-1 text-xs text-destructive">{errors["phone"]}</p>
                    )}
                  </div>
                </div>

                <div className="mt-5 grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="demo-city" className="text-xs font-semibold uppercase">
                      City
                    </label>
                    <input
                      id="demo-city"
                      name="city"
                      placeholder="Pune"
                      className={fieldClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="demo-state" className="text-xs font-semibold uppercase">
                      State
                    </label>
                    <input
                      id="demo-state"
                      name="state"
                      placeholder="Maharashtra"
                      className={fieldClass}
                    />
                  </div>
                </div>

                <div className="mt-5 grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="demo-date" className="text-xs font-semibold uppercase">
                      Preferred Date
                    </label>
                    <input
                      id="demo-date"
                      name="preferred-demo-date"
                      type="date"
                      min={today}
                      className={fieldClass}
                    />
                    {errors["preferred-demo-date"] && (
                      <p className="mt-1 text-xs text-destructive">{errors["preferred-demo-date"]}</p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="demo-time" className="text-xs font-semibold uppercase">
                      Preferred Time Slot
                    </label>
                    <select
                      id="demo-time"
                      name="preferred-demo-time"
                      className={fieldClass}
                    >
                      <option value="">Any time</option>
                      <option value="morning">Morning (10:00 - 13:00)</option>
                      <option value="afternoon">Afternoon (14:00 - 17:00)</option>
                      <option value="evening">Evening (17:00 - 19:00)</option>
                    </select>
                  </div>
                </div>

                <div className="mt-5">
                  <label htmlFor="demo-message" className="text-xs font-semibold uppercase">
                    Anything specific you'd like to see?
                  </label>
                  <textarea
                    id="demo-message"
                    name="message"
                    rows={4}
                    placeholder="Tell us about your team size, key programmes or any specific pain points you want the demo to focus on..."
                    className={fieldClass}
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="bg-brand text-[#30250a] mt-6 w-full rounded-xl px-6 py-3.5 text-center text-sm font-semibold shadow-soft transition-transform hover:-translate-y-0.5 disabled:opacity-50 cursor-pointer"
                >
                  {loading ? "Sending..." : "Submit Demo Request"}
                </button>
              </form>
            )}
          </div>
        </Reveal>

        <Reveal delay={100}>
          <div className="space-y-4">
            {sidePanel.map((item) => (
              <div key={item.title} className="surface-card rounded-2xl p-6">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-accent text-brand">
                  <item.icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-display font-semibold">{item.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{item.body}</p>
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
