import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import Link from "next/link";
import { Calendar, Settings, LayoutDashboard, Clock } from "lucide-react";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await connection();
  
  const supabase = await createClient();
  
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return redirect("/auth/login");
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Navigation */}
      <nav className="w-full flex justify-center border-b border-b-foreground/10 h-16">
        <div className="w-full max-w-7xl flex justify-between items-center p-3 px-5">
          <Link href="/" className="font-bold text-xl">
            📅 BookingApp
          </Link>
          <div className="flex items-center gap-4">
            <span className="text-sm text-muted-foreground">{user.email}</span>
            <form action="/auth/sign-out" method="post">
              <button
                type="submit"
                className="px-4 py-2 text-sm border rounded-md hover:bg-muted"
              >
                Sign Out
              </button>
            </form>
          </div>
        </div>
      </nav>

      <div className="flex flex-1">
        {/* Sidebar */}
        <aside className="w-64 border-r border-border p-4">
          <nav className="space-y-2">
            <Link
              href="/dashboard"
              className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-muted transition"
            >
              <LayoutDashboard className="w-5 h-5" />
              <span>Dashboard</span>
            </Link>
            <Link
              href="/dashboard/services"
              className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-muted transition"
            >
              <Calendar className="w-5 h-5" />
              <span>Services</span>
            </Link>
            <Link
              href="/dashboard/availability"
              className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-muted transition"
            >
              <Clock className="w-5 h-5" />
              <span>Availability</span>
            </Link>
            <Link
              href="/dashboard/bookings"
              className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-muted transition"
            >
              <Calendar className="w-5 h-5" />
              <span>Bookings</span>
            </Link>
            <Link
              href="/dashboard/settings"
              className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-muted transition"
            >
              <Settings className="w-5 h-5" />
              <span>Settings</span>
            </Link>
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-8">{children}</main>
      </div>
    </div>
  );
}
