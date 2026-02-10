import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CopyLinkButton } from "@/components/copy-link-button";
import Link from "next/link";
import { Calendar, DollarSign, Clock, TrendingUp } from "lucide-react";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Get stats
  const { data: services, count: servicesCount } = await supabase
    .from("services")
    .select("*", { count: "exact" })
    .eq("user_id", user?.id)
    .eq("is_active", true);

  const { data: bookings, count: bookingsCount } = await supabase
    .from("bookings")
    .select("*, service:services!inner(*)", { count: "exact" })
    .eq("service.user_id", user?.id)
    .gte("start_time", new Date().toISOString());

  const { data: completedBookings } = await supabase
    .from("bookings")
    .select("*, service:services!inner(*)")
    .eq("service.user_id", user?.id)
    .eq("payment_status", "paid")
    .eq("status", "completed");

  const totalRevenue = completedBookings?.reduce(
    (sum, booking) => sum + Number(booking.service?.price || 0),
    0
  ) || 0;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground">
          Welcome back! Here's an overview of your booking business.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Active Services</CardTitle>
            <Calendar className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{servicesCount || 0}</div>
            <p className="text-xs text-muted-foreground">
              <Link href="/dashboard/services" className="hover:underline">
                Manage services →
              </Link>
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Upcoming Bookings</CardTitle>
            <Clock className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{bookingsCount || 0}</div>
            <p className="text-xs text-muted-foreground">
              <Link href="/dashboard/bookings" className="hover:underline">
                View bookings →
              </Link>
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${totalRevenue.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">
              From completed bookings
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Completed</CardTitle>
            <TrendingUp className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{completedBookings?.length || 0}</div>
            <p className="text-xs text-muted-foreground">
              Successfully completed
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Link
            href="/dashboard/services/new"
            className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted transition"
          >
            <div>
              <h3 className="font-semibold">Create New Service</h3>
              <p className="text-sm text-muted-foreground">
                Add a new service for clients to book
              </p>
            </div>
            <span className="text-2xl">→</span>
          </Link>

          <Link
            href="/dashboard/availability"
            className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted transition"
          >
            <div>
              <h3 className="font-semibold">Set Availability</h3>
              <p className="text-sm text-muted-foreground">
                Configure your weekly schedule
              </p>
            </div>
            <span className="text-2xl">→</span>
          </Link>

          <div className="flex items-center justify-between p-4 border rounded-lg bg-muted/50">
            <div>
              <h3 className="font-semibold">Your Booking Page</h3>
              <p className="text-sm text-muted-foreground">
                {`${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}/book/${user?.id}`}
              </p>
            </div>
            <CopyLinkButton url={`${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}/book/${user?.id}`} />
          </div>
        </CardContent>
      </Card>

      {/* Recent Bookings */}
      {bookings && bookings.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Recent Bookings</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {bookings.slice(0, 5).map((booking: any) => (
                <div
                  key={booking.id}
                  className="flex items-center justify-between p-4 border rounded-lg"
                >
                  <div>
                    <h4 className="font-semibold">{booking.customer_name}</h4>
                    <p className="text-sm text-muted-foreground">
                      {booking.service?.name} • {new Date(booking.start_time).toLocaleDateString()} at{" "}
                      {new Date(booking.start_time).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                  <div className="text-right">
                    <span
                      className={`inline-block px-3 py-1 text-xs rounded-full ${
                        booking.payment_status === "paid"
                          ? "bg-green-100 text-green-800"
                          : "bg-yellow-100 text-yellow-800"
                      }`}
                    >
                      {booking.payment_status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
