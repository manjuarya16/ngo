import React, { useEffect } from "react";
import { ThemeProvider } from "../components/site/theme-provider";
import { Navbar } from "../components/site/navbar";
import { Footer } from "../components/site/footer";
import "../styles/landing.css";

interface LandingLayoutProps {
  children: React.ReactNode;
}

export default function LandingLayout({ children }: LandingLayoutProps) {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <ThemeProvider>
      <div className="landing-scope min-h-screen bg-background text-foreground font-sans antialiased selection:bg-brand selection:text-brand-foreground">
        <Navbar />
        <main id="main">{children}</main>
        <Footer />
      </div>
    </ThemeProvider>
  );
}
