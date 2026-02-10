import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { cryptomus } from "@/lib/cryptomus";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const signature = request.headers.get("sign");

    if (!signature) {
      return NextResponse.json(
        { error: "Missing signature" },
        { status: 400 }
      );
    }

    // Verify webhook signature
    if (!cryptomus.verifyWebhook(signature, body)) {
      return NextResponse.json(
        { error: "Invalid signature" },
        { status: 401 }
      );
    }

    const { order_id, status, payment_status } = body;

    const supabase = await createClient();

    // Find payment by order ID
    const { data: payment, error: paymentError } = await supabase
      .from("payments")
      .select("*, booking:bookings(*)")
      .eq("cryptomus_order_id", order_id)
      .single();

    if (paymentError || !payment) {
      return NextResponse.json(
        { error: "Payment not found" },
        { status: 404 }
      );
    }

    // Update payment status
    let newPaymentStatus = "pending";
    let bookingStatus = "pending";
    let bookingPaymentStatus = "pending";

    if (payment_status === "paid" || payment_status === "paid_over") {
      newPaymentStatus = "paid";
      bookingStatus = "confirmed";
      bookingPaymentStatus = "paid";
    } else if (payment_status === "cancel" || payment_status === "wrong_amount") {
      newPaymentStatus = "failed";
      bookingStatus = "cancelled";
      bookingPaymentStatus = "unpaid";
    } else if (payment_status === "refund") {
      newPaymentStatus = "refunded";
      bookingStatus = "cancelled";
      bookingPaymentStatus = "refunded";
    }

    // Update payment
    await supabase
      .from("payments")
      .update({
        payment_status: newPaymentStatus,
        transaction_hash: body.txid || null,
        payment_method: body.payer_currency || null,
      })
      .eq("id", payment.id);

    // Update booking
    await supabase
      .from("bookings")
      .update({
        status: bookingStatus,
        payment_status: bookingPaymentStatus,
      })
      .eq("id", payment.booking_id);

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Webhook error:", error);
    return NextResponse.json(
      { error: error.message || "Webhook processing failed" },
      { status: 500 }
    );
  }
}
