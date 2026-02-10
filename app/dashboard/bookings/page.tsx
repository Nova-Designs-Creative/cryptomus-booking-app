import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function BookingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: bookings } = await supabase
    .from("bookings")
    .select("*, service:services(*), payment:payments(*)")
    .eq("service.user_id", user?.id)
    .order("start_time", { ascending: true });

  const upcomingBookings = bookings?.filter(
    (b) => new Date(b.start_time) >= new Date()
  );
  const pastBookings = bookings?.filter(
    (b) => new Date(b.start_time) < new Date()
  );

  const StatusBadge = ({ status }: { status: string }) => {
    const colors: Record<string, string> = {
      pending: "bg-yellow-100 text-yellow-800",
      confirmed: "bg-green-100 text-green-800",
      cancelled: "bg-red-100 text-red-800",
      completed: "bg-blue-100 text-blue-800",
    };

    return (
      <span
        className={`inline-block px-3 py-1 text-xs rounded-full ${
          colors[status] || "bg-gray-100 text-gray-800"
        }`}
      >
        {status}
      </span>
    );
  };

  const PaymentBadge = ({ status }: { status: string }) => {
    const colors: Record<string, string> = {
      unpaid: "bg-gray-100 text-gray-800",
      pending: "bg-yellow-100 text-yellow-800",
      paid: "bg-green-100 text-green-800",
      refunded: "bg-red-100 text-red-800",
    };

    return (
      <span
        className={`inline-block px-3 py-1 text-xs rounded-full ${
          colors[status] || "bg-gray-100 text-gray-800"
        }`}
      >
        {status}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Bookings</h1>
        <p className="text-muted-foreground">
          Manage all your appointments
        </p>
      </div>

      {/* Upcoming Bookings */}
      <Card>
        <CardHeader>
          <CardTitle>Upcoming Bookings ({upcomingBookings?.length || 0})</CardTitle>
        </CardHeader>
        <CardContent>
          {!upcomingBookings || upcomingBookings.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">
              No upcoming bookings
            </p>
          ) : (
            <div className="space-y-4">
              {upcomingBookings.map((booking: any) => (
                <div
                  key={booking.id}
                  className="border rounded-lg p-4 hover:bg-muted/50 transition"
                >
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h3 className="font-semibold text-lg">
                        {booking.customer_name}
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        {booking.customer_email}
                        {booking.customer_phone && ` • ${booking.customer_phone}`}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <StatusBadge status={booking.status} />
                      <PaymentBadge status={booking.payment_status} />
                    </div>
                  </div>

                  <div className="grid md:grid-cols-3 gap-4 text-sm">
                    <div>
                      <span className="text-muted-foreground">Service:</span>
                      <p className="font-medium">{booking.service?.name}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Date & Time:</span>
                      <p className="font-medium">
                        {new Date(booking.start_time).toLocaleDateString()} at{" "}
                        {new Date(booking.start_time).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Duration:</span>
                      <p className="font-medium">
                        {booking.service?.duration} minutes
                      </p>
                    </div>
                  </div>

                  {booking.notes && (
                    <div className="mt-3 text-sm">
                      <span className="text-muted-foreground">Notes:</span>
                      <p className="mt-1 text-muted-foreground italic">
                        {booking.notes}
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Past Bookings */}
      <Card>
        <CardHeader>
          <CardTitle>Past Bookings ({pastBookings?.length || 0})</CardTitle>
        </CardHeader>
        <CardContent>
          {!pastBookings || pastBookings.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">
              No past bookings
            </p>
          ) : (
            <div className="space-y-4">
              {pastBookings.slice(0, 10).map((booking: any) => (
                <div
                  key={booking.id}
                  className="border rounded-lg p-4 opacity-75"
                >
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h3 className="font-semibold">{booking.customer_name}</h3>
                      <p className="text-sm text-muted-foreground">
                        {booking.customer_email}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <StatusBadge status={booking.status} />
                      <PaymentBadge status={booking.payment_status} />
                    </div>
                  </div>

                  <div className="grid md:grid-cols-3 gap-4 text-sm">
                    <div>
                      <span className="text-muted-foreground">Service:</span>
                      <p className="font-medium">{booking.service?.name}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Date:</span>
                      <p className="font-medium">
                        {new Date(booking.start_time).toLocaleDateString()}
                      </p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Price:</span>
                      <p className="font-medium">
                        ${booking.service?.price}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
