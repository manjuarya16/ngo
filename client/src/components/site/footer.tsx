import type React from "react";
import { ArrowRight, ArrowUp, Mail, Phone } from "lucide-react";
import { Image, Link } from "./next-compat";
import "./footer.css";

const LinkedinIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
    <rect x="2" y="9" width="4" height="12" />
    <circle cx="4" cy="4" r="2" />
  </svg>
);

const InstagramIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
  </svg>
);

const FacebookIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
  </svg>
);

const columns = [
  {
    title: "Product",
    links: [
      { label: "Features", to: "/features" },
      { label: "Modules", to: "/modules" },
      { label: "Pricing", to: "/pricing" },
      { label: "FAQ", to: "/faq" },
    ],
  },
  {
    title: "Quick Links",
    links: [
      { label: "About", to: "/about" },
      { label: "Talk to sales", to: "/book-a-demo" },
    ],
  },
] as const;

const socialLinks = [
  {
    Icon: LinkedinIcon,
    label: "LinkedIn",
    link: "https://www.linkedin.com/company/imorse-technologies-pvt-ltd/",
  },
  {
    Icon: InstagramIcon,
    label: "Instagram",
    link: "https://www.instagram.com/imorsetechnologies/",
  },
  {
    Icon: FacebookIcon,
    label: "Facebook",
    link: "https://www.facebook.com/imorsetechnologies/",
  },
];

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="site-footer-cta">
          <div>
            <h2>Ready to bring your NGO together?</h2>
            <p>See how NGO Hive fits the way your team works.</p>
          </div>
          <Link href="/book-a-demo" className="site-footer-cta-button">
            Talk to sales <ArrowRight aria-hidden="true" />
          </Link>
        </div>

        <div className="site-footer-columns">
          <div className="site-footer-brand">
            <Link href="/" className="site-footer-logo" aria-label="NGO Hive home">
              <Image
                src="/logo/logo-2.png"
                alt="NGO Hive Management System"
                width={281}
                height={88}
                className="h-14 w-auto max-w-full object-contain"
              />
            </Link>
            <p>
              NGO Hive management software that brings beneficiaries, donors, projects, volunteers,
              inventory, branches and reporting into one secure cloud platform.
            </p>
            <p className="site-footer-byline">NGO Hive By iMorse Technologies Pvt Ltd</p>
            <div className="site-footer-socials">
              {socialLinks.map(({ Icon, label, link }) => (
                <a key={label} href={link} target="_blank" rel="noreferrer noopener" aria-label={label}>
                  <Icon aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>

          {columns.map((column) => (
            <nav className="site-footer-nav" aria-label={column.title} key={column.title}>
              <h3>{column.title}</h3>
              <ul>
                {column.links.map((link) => (
                  <li key={link.label}>
                    <Link href={link.to}>{link.label}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <div className="site-footer-contact">
            <h3>Contact</h3>
            <a className="site-footer-contact-card" href="tel:+918956308346">
              <span><Phone aria-hidden="true" /></span>
              <div><small>Call us</small>+91 89563 08346</div>
            </a>
            <a className="site-footer-contact-card" href="tel:+919860431321">
              <span><Phone aria-hidden="true" /></span>
              <div><small>Call us</small>+91 98604 31321</div>
            </a>
            <a className="site-footer-contact-card" href="mailto:info@imorsetech.com">
              <span><Mail aria-hidden="true" /></span>
              <div><small>Email us</small>info@imorsetech.com</div>
            </a>
          </div>
        </div>

        <div className="site-footer-bottom">
          <span>© {new Date().getFullYear()} iMorse Technologies Pvt. Ltd. All rights reserved.</span>
          {/* <div>
            <Link href="/privacy-policy">Privacy Policy</Link>
            <Link href="/terms-of-service">Terms of Service</Link>
          </div> */}
        </div>
      </div>
      <button
        className="site-footer-back-to-top"
        type="button"
        aria-label="Back to top"
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      >
        <ArrowUp aria-hidden="true" />
      </button>
    </footer>
  );
}
