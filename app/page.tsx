import { AuthButton } from "@/components/auth-button";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { hasEnvVars } from "@/lib/utils";
import Link from "next/link";
import { Suspense } from "react";
import { Calendar, Clock, Shield, Zap } from "lucide-react";

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col">
      <nav className="w-full flex justify-center border-b border-b-foreground/10 h-16">
        <div className="w-full max-w-7xl flex justify-between items-center p-3 px-5 text-sm">
          <div className="flex gap-5 items-center font-bold text-xl">
            <Link href={"/"}>📅 BookingApp</Link>
          </div>
          <div className="flex items-center gap-4">
            <ThemeSwitcher />
            {hasEnvVars && (
              <Suspense>
                <AuthButton />
              </Suspense>
            )}
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="flex-1 flex flex-col items-center justify-center px-4 py-20 bg-gradient-to-b from-background to-muted/20">
        <div className="max-w-4xl text-center space-y-6">
          <h1 className="text-5xl md:text-6xl font-bold tracking-tight">
            Schedule Meetings,
            <br />
            <span className="text-primary">Accept Crypto Payments</span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            The modern alternative to Calendly. Create booking pages, manage availability,
            and accept cryptocurrency payments seamlessly with Cryptomus.
          </p>
          <div className="flex gap-4 justify-center pt-6">
            <Link
              href="/auth/sign-up"
              className="px-8 py-3 bg-primary text-primary-foreground rounded-lg font-semibold hover:opacity-90 transition"
            >
              Get Started Free
            </Link>
            <Link
              href="/dashboard"
              className="px-8 py-3 border border-border rounded-lg font-semibold hover:bg-muted transition"
            >
              View Dashboard
            </Link>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-12">Why Choose BookingApp?</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="flex flex-col items-center text-center space-y-3 p-6 border rounded-lg">
              <Calendar className="w-12 h-12 text-primary" />
              <h3 className="text-xl font-semibold">Easy Scheduling</h3>
              <p className="text-muted-foreground">
                Set your availability once and let clients book time with you automatically
              </p>
            </div>
            <div className="flex flex-col items-center text-center space-y-3 p-6 border rounded-lg">
              <Shield className="w-12 h-12 text-primary" />
              <h3 className="text-xl font-semibold">Crypto Payments</h3>
              <p className="text-muted-foreground">
                Accept Bitcoin, Ethereum, and other cryptocurrencies via Cryptomus
              </p>
            </div>
            <div className="flex flex-col items-center text-center space-y-3 p-6 border rounded-lg">
              <Clock className="w-12 h-12 text-primary" />
              <h3 className="text-xl font-semibold">Time Zone Support</h3>
              <p className="text-muted-foreground">
                Automatic timezone detection ensures no missed appointments
              </p>
            </div>
            <div className="flex flex-col items-center text-center space-y-3 p-6 border rounded-lg">
              <Zap className="w-12 h-12 text-primary" />
              <h3 className="text-xl font-semibold">Instant Notifications</h3>
              <p className="text-muted-foreground">
                Get notified immediately when someone books a meeting with you
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 bg-muted/30">
        <div className="max-w-4xl mx-auto text-center space-y-6">
          <h2 className="text-4xl font-bold">Ready to Get Started?</h2>
          <p className="text-xl text-muted-foreground">
            Join thousands of professionals using BookingApp to streamline their scheduling
          </p>
          <Link
            href="/auth/sign-up"
            className="inline-block px-8 py-3 bg-primary text-primary-foreground rounded-lg font-semibold hover:opacity-90 transition"
          >
            Create Your Free Account
          </Link>
        </div>
      </section>

      <footer className="w-full flex items-center justify-center border-t mx-auto text-center text-xs gap-8 py-8">
        <p>
          Powered by{" "}
          <a
            href="https://supabase.com"
            target="_blank"
            className="font-bold hover:underline"
            rel="noreferrer"
          >
            Supabase
          </a>
          {" & "}
          <a
            href="https://cryptomus.com"
            target="_blank"
            className="font-bold hover:underline"
            rel="noreferrer"
          >
            Cryptomus
          </a>
        </p>
      </footer>
    </main>
  );
}
