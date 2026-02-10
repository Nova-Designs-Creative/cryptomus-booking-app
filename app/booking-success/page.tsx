import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { CheckCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function BookingSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ booking_id?: string }>;
}) {
  const { booking_id } = await searchParams;
  const supabase = await createClient();

  let booking = null;
  if (booking_id) {
    const { data } = await supabase
      .from("bookings")
      .select("*, service:services(*)")
      .eq("id", booking_id)
      .single();
    booking = data;
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 bg-background">
      <Card className="max-w-2xl w-full">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <CheckCircle className="w-16 h-16 text-green-500" />
          </div>
          <CardTitle className="text-3xl">Booking Confirmed!</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {booking && (
            <div className="space-y-4 p-6 bg-muted/50 rounded-lg">
              <h3 className="font-semibold text-lg">Booking Details</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Service:</span>
                  <span className="font-medium">{booking.service?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Date:</span>
                  <span className="font-medium">
                    {new Date(booking.start_time).toLocaleDateString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Time:</span>
                  <span className="font-medium">
                    {new Date(booking.start_time).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Duration:</span>
                  <span className="font-medium">{booking.service?.duration} minutes</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Customer:</span>
                  <span className="font-medium">{booking.customer_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Email:</span>
                  <span className="font-medium">{booking.customer_email}</span>
                </div>
                <div className="flex justify-between pt-2 border-t">
                  <span className="text-muted-foreground">Payment Status:</span>
                  <span className={`font-medium ${
                    booking.payment_status === 'paid' 
                      ? 'text-green-600' 
                      : 'text-yellow-600'
                  }`}>
                    {booking.payment_status.toUpperCase()}
                  </span>
                </div>
              </div>
            </div>
          )}

          <div className="space-y-3 text-center">
            <p className="text-muted-foreground">
              A confirmation email has been sent to your email address with all the details.
            </p>
            {booking?.payment_status === 'pending' && (
              <p className="text-sm text-yellow-600">
                Your payment is being processed. You'll receive another email once it's confirmed.
              </p>
            )}
          </div>

          <div className="flex gap-4 justify-center pt-4">
            <Link
              href="/"
              className="px-6 py-2 bg-primary text-primary-foreground rounded-lg hover:opacity-90"
            >
              Back to Home
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
