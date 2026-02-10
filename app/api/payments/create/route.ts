import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { cryptomus } from "@/lib/cryptomus";

export async function POST(request: NextRequest) {
  try {
    const { booking_id, amount, currency } = await request.json();

    const supabase = await createClient();

    // Verify booking exists
    const { data: booking, error: bookingError } = await supabase
      .from("bookings")
      .select("*")
      .eq("id", booking_id)
      .single();

    if (bookingError || !booking) {
      return NextResponse.json(
        { error: "Booking not found" },
        { status: 404 }
      );
    }

    // Create Cryptomus payment
    const orderId = `booking_${booking_id}_${Date.now()}`;
    const callbackUrl = `${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}/api/payments/webhook`;
    const returnUrl = `${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}/booking-success?booking_id=${booking_id}`;

    const paymentResponse = await cryptomus.createPayment({
      amount: amount.toString(),
      currency: currency || "USD",
      order_id: orderId,
      url_callback: callbackUrl,
      url_return: returnUrl,
      lifetime: 3600, // 1 hour
    });

    // Save payment to database
    const { error: paymentError } = await supabase.from("payments").insert({
      booking_id: booking_id,
      amount: amount,
      currency: currency || "USD",
      cryptomus_order_id: orderId,
      payment_status: "pending",
      payment_url: paymentResponse.result.url,
    });

    if (paymentError) {
      return NextResponse.json(
        { error: "Failed to create payment record" },
        { status: 500 }
      );
    }

    // Update booking status
    await supabase
      .from("bookings")
      .update({ payment_status: "pending" })
      .eq("id", booking_id);

    return NextResponse.json({
      payment_url: paymentResponse.result.url,
      order_id: orderId,
    });
  } catch (error: any) {
    console.error("Payment creation error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to create payment" },
      { status: 500 }
    );
  }
}
