"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Availability } from "@/lib/types";

const DAYS_OF_WEEK = [
  { value: 0, label: "Sunday" },
  { value: 1, label: "Monday" },
  { value: 2, label: "Tuesday" },
  { value: 3, label: "Wednesday" },
  { value: 4, label: "Thursday" },
  { value: 5, label: "Friday" },
  { value: 6, label: "Saturday" },
];

export default function AvailabilityPage() {
  const router = useRouter();
  const [availability, setAvailability] = useState<Availability[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [newSlot, setNewSlot] = useState({
    day_of_week: 1,
    start_time: "09:00",
    end_time: "17:00",
  });

  useEffect(() => {
    loadAvailability();
  }, []);

  const loadAvailability = async () => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.push("/auth/sign-in");
      return;
    }

    const { data } = await supabase
      .from("availability")
      .select("*")
      .eq("user_id", user.id)
      .order("day_of_week", { ascending: true })
      .order("start_time", { ascending: true });

    if (data) setAvailability(data);
    setLoading(false);
  };

  const handleAddSlot = async () => {
    setSaving(true);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return;

    const { error } = await supabase.from("availability").insert({
      user_id: user.id,
      day_of_week: newSlot.day_of_week,
      start_time: newSlot.start_time,
      end_time: newSlot.end_time,
      is_active: true,
    });

    if (error) {
      alert("Error adding availability: " + error.message);
    } else {
      await loadAvailability();
      setNewSlot({ day_of_week: 1, start_time: "09:00", end_time: "17:00" });
    }
    setSaving(false);
  };

  const handleDeleteSlot = async (id: string) => {
    if (!confirm("Are you sure you want to delete this availability slot?")) {
      return;
    }

    const supabase = createClient();
    const { error } = await supabase.from("availability").delete().eq("id", id);

    if (error) {
      alert("Error deleting availability: " + error.message);
    } else {
      await loadAvailability();
    }
  };

  if (loading) {
    return <div>Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Availability</h1>
        <p className="text-muted-foreground">
          Set your weekly availability for bookings
        </p>
      </div>

      {/* Add New Slot */}
      <Card>
        <CardHeader>
          <CardTitle>Add Availability Slot</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">Day</label>
              <select
                value={newSlot.day_of_week}
                onChange={(e) =>
                  setNewSlot({
                    ...newSlot,
                    day_of_week: parseInt(e.target.value),
                  })
                }
                className="w-full px-3 py-2 border rounded-lg"
              >
                {DAYS_OF_WEEK.map((day) => (
                  <option key={day.value} value={day.value}>
                    {day.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Start Time</label>
              <input
                type="time"
                value={newSlot.start_time}
                onChange={(e) =>
                  setNewSlot({ ...newSlot, start_time: e.target.value })
                }
                className="w-full px-3 py-2 border rounded-lg"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">End Time</label>
              <input
                type="time"
                value={newSlot.end_time}
                onChange={(e) =>
                  setNewSlot({ ...newSlot, end_time: e.target.value })
                }
                className="w-full px-3 py-2 border rounded-lg"
              />
            </div>

            <div className="flex items-end">
              <button
                onClick={handleAddSlot}
                disabled={saving}
                className="w-full px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:opacity-90 disabled:opacity-50"
              >
                {saving ? "Adding..." : "Add Slot"}
              </button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Current Availability */}
      <Card>
        <CardHeader>
          <CardTitle>Current Availability</CardTitle>
        </CardHeader>
        <CardContent>
          {availability.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">
              No availability slots set. Add your first slot above.
            </p>
          ) : (
            <div className="space-y-2">
              {DAYS_OF_WEEK.map((day) => {
                const daySlots = availability.filter(
                  (a) => a.day_of_week === day.value && a.is_active
                );

                if (daySlots.length === 0) return null;

                return (
                  <div key={day.value} className="border rounded-lg p-4">
                    <h3 className="font-semibold mb-2">{day.label}</h3>
                    <div className="space-y-2">
                      {daySlots.map((slot) => (
                        <div
                          key={slot.id}
                          className="flex justify-between items-center bg-muted p-3 rounded"
                        >
                          <span className="text-sm">
                            {slot.start_time} - {slot.end_time}
                          </span>
                          <button
                            onClick={() => handleDeleteSlot(slot.id)}
                            className="text-sm text-red-600 hover:text-red-800"
                          >
                            Delete
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
