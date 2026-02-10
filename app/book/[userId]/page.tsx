import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { BookingCalendar } from "@/components/booking-calendar";
import Link from "next/link";

export const dynamic = 'force-dynamic';

export default async function BookingPage({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const { userId } = await params;
  const supabase = await createClient();

  // Get user profile
  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .single();

  if (!profile) {
    return notFound();
  }

  // Get active services
  const { data: services } = await supabase
    .from("services")
    .select("*")
    .eq("user_id", userId)
    .eq("is_active", true)
    .order("created_at", { ascending: true });

  // Get availability
  const { data: availability } = await supabase
    .from("availability")
    .select("*")
    .eq("user_id", userId)
    .eq("is_active", true)
    .order("day_of_week", { ascending: true });

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <nav className="w-full flex justify-center border-b border-b-foreground/10 h-16">
        <div className="w-full max-w-7xl flex justify-between items-center p-3 px-5">
          <Link href="/" className="font-bold text-xl">
            📅 BookingApp
          </Link>
        </div>
      </nav>

      <div className="max-w-6xl mx-auto px-4 py-12">
        {/* Profile Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold mb-2">
            {profile.full_name || profile.email}
          </h1>
          <p className="text-muted-foreground">
            Select a service and book a time slot
          </p>
        </div>

        {/* Services Grid */}
        {!services || services.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">
              No services available for booking at this time.
            </p>
          </div>
        ) : (
          <BookingCalendar
            services={services}
            availability={availability || []}
            userId={userId}
          />
        )}
      </div>
    </div>
  );
}
