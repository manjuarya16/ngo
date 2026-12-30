import { z } from "zod";
import API from "../config";

const demoRequestSchema = z.object({
  name: z.string().trim().min(2).max(120),
  organization: z.string().trim().min(2).max(160),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().min(8).max(40),
  city: z.string().trim().max(120),
  state: z.string().trim().max(120),
  preferredDemoDate: z.string().max(20),
  preferredDemoTime: z.string().max(20),
  message: z.string().trim().max(5000),
  submittedAt: z.string().max(80),
});

export type DemoRequestInput = z.infer<typeof demoRequestSchema>;

const APPS_SCRIPT_URL =
  "https://script.google.com/macros/s/AKfycbwzIfYTvL1t35ZSFmZ7eIl4_HS0-G8DSvu1PI_YZs32jrk3RfIuULjeT0XbCgSM-1vN/exec";

export async function sendDemoRequest(input: { data: unknown }) {
  const parsed = demoRequestSchema.safeParse(input?.data ?? input);
  if (!parsed.success) {
    throw new Error(`Invalid submission data: ${parsed.error.message}`);
  }
  const data = parsed.data;

  try {
    await fetch(APPS_SCRIPT_URL, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...data, to: "info@imorsetech.com" }),
    });
  } catch (err) {
    console.warn("Apps Script submission error:", err);
  }

  // Also submit to backend API if available
  try {
    await API.post("/book-demo", {
      full_name: data.name,
      organization_name: data.organization,
      email: data.email,
      phone: data.phone,
      city: data.city,
      state: data.state,
      preferred_date: data.preferredDemoDate,
      preferred_time: data.preferredDemoTime,
      message: data.message,
    });
  } catch (backendErr) {
    // Backend API might not require OTP on this public endpoint or may log
    console.log("Backend sync logged:", backendErr);
  }

  return { sent: true };
}
