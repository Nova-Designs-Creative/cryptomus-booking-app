"use client";

import { useState } from "react";
import { Service, Availability } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

interface BookingCalendarProps {
  services: Service[];
  availability: Availability[];
  userId: string;
}

export function BookingCalendar({
  services,
  availability,
  userId,
}: BookingCalendarProps) {
  const router = useRouter();
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [customerInfo, setCustomerInfo] = useState({
    name: "",
    email: "",
    phone: "",
    notes: "",
  });
  const [loading, setLoading] = useState(false);

  // Generate available time slots based on availability
  const getAvailableSlots = () => {
    if (!selectedDate || !selectedService) return [];

    const dayOfWeek = selectedDate.getDay();
    const dayAvailability = availability.filter((a) => a.day_of_week === dayOfWeek);

    if (dayAvailability.length === 0) return [];

    const slots: string[] = [];
    dayAvailability.forEach((avail) => {
      const [startHour, startMinute] = avail.start_time.split(":").map(Number);
      const [endHour, endMinute] = avail.end_time.split(":").map(Number);

      let currentHour = startHour;
      let currentMinute = startMinute;

      while (
        currentHour < endHour ||
        (currentHour === endHour && currentMinute < endMinute)
      ) {
        const timeString = `${String(currentHour).padStart(2, "0")}:${String(
          currentMinute
        ).padStart(2, "0")}`;
        slots.push(timeString);

        // Add service duration
        currentMinute += selectedService.duration;
        if (currentMinute >= 60) {
          currentHour += Math.floor(currentMinute / 60);
          currentMinute = currentMinute % 60;
        }
      }
    });

    return slots;
  };

  const handleBooking = async () => {
    if (!selectedService || !selectedDate || !selectedTime) return;

    setLoading(true);

    try {
      const supabase = createClient();

      // Create booking time
      const [hours, minutes] = selectedTime.split(":").map(Number);
      const startTime = new Date(selectedDate);
      startTime.setHours(hours, minutes, 0, 0);

      const endTime = new Date(startTime);
      endTime.setMinutes(endTime.getMinutes() + selectedService.duration);

      // Create booking
      const { data: booking, error: bookingError } = await supabase
        .from("bookings")
        .insert({
          service_id: selectedService.id,
          customer_name: customerInfo.name,
          customer_email: customerInfo.email,
          customer_phone: customerInfo.phone || null,
          start_time: startTime.toISOString(),
          end_time: endTime.toISOString(),
          notes: customerInfo.notes || null,
          status: "pending",
          payment_status: "unpaid",
        })
        .select()
        .single();

      if (bookingError) throw bookingError;

      // Create payment with Cryptomus
      const response = await fetch("/api/payments/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          booking_id: booking.id,
          amount: selectedService.price,
          currency: selectedService.currency,
        }),
      });

      const payment = await response.json();

      if (payment.error) throw new Error(payment.error);

      // Redirect to payment page
      window.location.href = payment.payment_url;
    } catch (error: any) {
      alert("Error creating booking: " + error.message);
      setLoading(false);
    }
  };

  const availableSlots = getAvailableSlots();

  return (
    <div className="space-y-8">
      {/* Step 1: Select Service */}
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Step 1: Select a Service</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((service) => (
              <button
                key={service.id}
                onClick={() => {
                  setSelectedService(service);
                  setSelectedTime(null);
                }}
                className={`group relative p-6 border-2 rounded-xl text-left transition-all duration-300 ${
                  selectedService?.id === service.id
                    ? "border-primary bg-primary/10 shadow-lg scale-[1.02]"
                    : "border-border hover:border-primary/50 hover:shadow-md hover:scale-[1.01]"
                }`}
              >
                <div className="space-y-3">
                  <h3 className="font-bold text-lg group-hover:text-primary transition-colors">
                    {service.name}
                  </h3>
                  <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed">
                    {service.description}
                  </p>
                  <div className="flex items-center justify-between pt-2 border-t">
                    <div className="flex items-center gap-2 text-sm">
                      <svg className="w-4 h-4 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <span className="text-muted-foreground">{service.duration} min</span>
                    </div>
                    <span className="font-bold text-lg text-primary">
                      ${service.price}
                    </span>
                  </div>
                </div>
                {selectedService?.id === service.id && (
                  <div className="absolute top-3 right-3">
                    <svg className="w-6 h-6 text-primary" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                  </div>
                )}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {selectedService && (
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Step 2: Select Date & Time */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-xl">Step 2: Select Date & Time</CardTitle>
            </CardHeader>
            <CardContent className="space-y-8">
              <div>
                <h4 className="font-semibold text-base mb-6">Choose a Date</h4>
                <div className="flex justify-center">
                  <Calendar
                    mode="single"
                    selected={selectedDate}
                    onSelect={(date) => {
                      setSelectedDate(date);
                      setSelectedTime(null);
                    }}
                    disabled={(date: Date) => date.getTime() < Date.now() - 86400000}
                    className="rounded-xl border-2 bg-card shadow-sm"
                  />
                </div>
              </div>

              {selectedDate && availableSlots.length > 0 && (
                <div>
                  <h4 className="font-semibold text-base mb-4">Available Time Slots</h4>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 max-h-80 overflow-y-auto pr-2 custom-scrollbar">
                    {availableSlots.map((slot) => (
                      <button
                        key={slot}
                        onClick={() => setSelectedTime(slot)}
                        className={`px-4 py-4 border-2 rounded-xl text-base font-semibold transition-all duration-200 ${
                          selectedTime === slot
                            ? "border-primary bg-primary text-primary-foreground shadow-lg scale-105 ring-2 ring-primary ring-offset-2"
                            : "border-border hover:border-primary hover:shadow-md hover:scale-102 bg-card hover:bg-primary/5"
                        }`}
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {selectedDate && availableSlots.length === 0 && (
                <div className="text-center p-8 bg-muted/50 rounded-xl border-2 border-dashed">
                  <svg className="w-12 h-12 mx-auto mb-3 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <p className="text-muted-foreground font-medium">
                    No available time slots for this date.
                  </p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Please select a different date.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Step 3: Enter Details */}
          <Card className="lg:sticky lg:top-8 h-fit">
            <CardHeader>
              <CardTitle className="text-xl">Step 3: Your Details</CardTitle>
            </CardHeader>
            <CardContent>
              <form className="space-y-5">
                <div>
                  <label className="block text-sm font-semibold mb-2">
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={customerInfo.name}
                    onChange={(e) =>
                      setCustomerInfo({ ...customerInfo, name: e.target.value })
                    }
                    className="w-full px-4 py-3 border-2 rounded-lg text-sm focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all outline-none bg-background"
                    placeholder="John Doe"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-2">
                    Email <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={customerInfo.email}
                    onChange={(e) =>
                      setCustomerInfo({ ...customerInfo, email: e.target.value })
                    }
                    className="w-full px-4 py-3 border-2 rounded-lg text-sm focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all outline-none bg-background"
                    placeholder="john@example.com"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-2">Phone</label>
                  <input
                    type="tel"
                    value={customerInfo.phone}
                    onChange={(e) =>
                      setCustomerInfo({ ...customerInfo, phone: e.target.value })
                    }
                    className="w-full px-4 py-3 border-2 rounded-lg text-sm focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all outline-none bg-background"
                    placeholder="+1 (555) 000-0000"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-2">
                    Additional Notes
                  </label>
                  <textarea
                    value={customerInfo.notes}
                    onChange={(e) =>
                      setCustomerInfo({ ...customerInfo, notes: e.target.value })
                    }
                    rows={4}
                    className="w-full px-4 py-3 border-2 rounded-lg text-sm focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all outline-none resize-none bg-background"
                    placeholder="Any special requests or questions?"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleBooking}
                  disabled={
                    !selectedTime ||
                    !customerInfo.name ||
                    !customerInfo.email ||
                    loading
                  }
                  className="w-full px-6 py-4 bg-primary text-primary-foreground rounded-xl font-bold text-base hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-lg hover:shadow-xl disabled:shadow-none flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Processing...
                    </>
                  ) : (
                    <>
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      Book & Pay with Crypto
                    </>
                  )}
                </button>
              </form>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
