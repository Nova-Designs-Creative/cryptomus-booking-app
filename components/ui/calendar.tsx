"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export type CalendarProps = {
  mode?: "single";
  selected?: Date;
  onSelect?: (date: Date | undefined) => void;
  disabled?: (date: Date) => boolean;
  className?: string;
};

export function Calendar({
  mode = "single",
  selected,
  onSelect,
  disabled,
  className = "",
}: CalendarProps) {
  const [currentMonth, setCurrentMonth] = React.useState(
    selected || new Date()
  );

  const monthStart = new Date(
    currentMonth.getFullYear(),
    currentMonth.getMonth(),
    1
  );
  const monthEnd = new Date(
    currentMonth.getFullYear(),
    currentMonth.getMonth() + 1,
    0
  );

  const startDate = new Date(monthStart);
  startDate.setDate(startDate.getDate() - startDate.getDay());

  const endDate = new Date(monthEnd);
  endDate.setDate(endDate.getDate() + (6 - endDate.getDay()));

  const days = [];
  const current = new Date(startDate);
  while (current <= endDate) {
    days.push(new Date(current));
    current.setDate(current.getDate() + 1);
  }

  const isSelected = (date: Date) => {
    if (!selected) return false;
    return (
      date.getDate() === selected.getDate() &&
      date.getMonth() === selected.getMonth() &&
      date.getFullYear() === selected.getFullYear()
    );
  };

  const isToday = (date: Date) => {
    const today = new Date();
    return (
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear()
    );
  };

  const isDisabled = (date: Date) => {
    return disabled ? disabled(date) : false;
  };

  const isCurrentMonth = (date: Date) => {
    return date.getMonth() === currentMonth.getMonth();
  };

  const handleDateClick = (date: Date) => {
    if (isDisabled(date)) return;
    
    // Allow toggling - if clicking the same date, deselect it
    if (isSelected(date)) {
      onSelect?.(undefined);
    } else {
      onSelect?.(date);
    }
  };

  return (
    <div className={cn("p-6", className)}>
      {/* Month Navigation */}
      <div className="flex justify-between items-center mb-6">
        <button
          type="button"
          onClick={() =>
            setCurrentMonth(
              new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1)
            )
          }
          className="h-9 w-9 bg-transparent p-0 hover:bg-muted rounded-lg transition-all border border-transparent hover:border-primary/20 flex items-center justify-center"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <div className="text-lg font-bold">
          {currentMonth.toLocaleDateString("en-US", {
            month: "long",
            year: "numeric",
          })}
        </div>
        <button
          type="button"
          onClick={() =>
            setCurrentMonth(
              new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1)
            )
          }
          className="h-9 w-9 bg-transparent p-0 hover:bg-muted rounded-lg transition-all border border-transparent hover:border-primary/20 flex items-center justify-center"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      {/* Day Headers */}
      <div className="grid grid-cols-7 mb-2">
        {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((day) => (
          <div
            key={day}
            className="text-muted-foreground text-center text-sm font-semibold uppercase tracking-wide h-11 flex items-center justify-center"
          >
            {day}
          </div>
        ))}
      </div>

      {/* Calendar Days */}
      <div className="grid grid-cols-7 gap-1">
        {days.map((date, index) => {
          const selected = isSelected(date);
          const disabled = isDisabled(date);
          const currentMonth = isCurrentMonth(date);
          const today = isToday(date);

          return (
            <button
              key={index}
              type="button"
              onClick={() => handleDateClick(date)}
              disabled={disabled}
              className={cn(
                "h-11 w-11 p-0 font-medium rounded-lg transition-all border-2 border-transparent flex items-center justify-center",
                !currentMonth && "text-muted-foreground/30 opacity-50",
                currentMonth && !disabled && !selected && "hover:bg-primary/10 hover:scale-110 hover:font-bold",
                selected && "bg-primary text-primary-foreground font-bold shadow-lg scale-110 border-primary hover:bg-primary",
                today && !selected && "bg-accent text-accent-foreground font-bold ring-2 ring-primary ring-offset-2",
                disabled && "text-muted-foreground/20 opacity-50 cursor-not-allowed hover:bg-transparent hover:scale-100",
                !disabled && "cursor-pointer"
              )}
            >
              {date.getDate()}
            </button>
          );
        })}
      </div>
    </div>
  );
}
