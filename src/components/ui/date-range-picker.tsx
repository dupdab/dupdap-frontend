"use client";

import * as React from "react";
import { Calendar as CalendarIcon } from "lucide-react";
import { format, isValid, parse } from "date-fns";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

export interface DateRangePickerProps {
  value?: { from?: Date; to?: Date };
  onChange?: (range: { from?: Date; to?: Date } | undefined) => void;
  className?: string;
  placeholder?: string;
  disabled?: boolean;
}

const DATE_FORMAT = "dd/MM/yyyy";

function parseTypedDate(input: string): Date | undefined {
  const trimmed = input.trim();
  if (!trimmed) return undefined;
  const parsed = parse(trimmed, DATE_FORMAT, new Date());
  return isValid(parsed) ? parsed : undefined;
}

export function DateRangePicker({
  value,
  onChange,
  className,
  placeholder = "DD/MM/YYYY",
  disabled,
}: DateRangePickerProps) {
  const [open, setOpen] = React.useState(false);
  const [inputValue, setInputValue] = React.useState(
    value?.from ? format(value.from, DATE_FORMAT) : ""
  );
  const [month, setMonth] = React.useState<Date>(value?.from ?? new Date());

  React.useEffect(() => {
    setInputValue(value?.from ? format(value.from, DATE_FORMAT) : "");
    if (value?.from) setMonth(value.from);
  }, [value?.from]);

  const handleBlur = () => {
    const trimmed = inputValue.trim();
    if (!trimmed) {
      onChange?.(undefined);
      return;
    }
    const parsed = parseTypedDate(trimmed);
    if (parsed) {
      setInputValue(format(parsed, DATE_FORMAT));
      setMonth(parsed);
      onChange?.({ from: parsed, to: value?.to });
    } else {
      // Revert invalid input to the last valid value
      setInputValue(value?.from ? format(value.from, DATE_FORMAT) : "");
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleBlur();
    }
  };

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <input
        type="text"
        inputMode="numeric"
        aria-label="Date (DD/MM/YYYY)"
        placeholder={placeholder}
        value={inputValue}
        disabled={disabled}
        onChange={(e) => setInputValue(e.target.value)}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        className={cn(
          "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        )}
      />
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="icon"
            disabled={disabled}
            aria-label="Open calendar"
          >
            <CalendarIcon className="h-4 w-4" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="range"
            month={month}
            onMonthChange={setMonth}
            selected={value as any}
            onSelect={(range) => {
              onChange?.(range as { from?: Date; to?: Date } | undefined);
              if (range?.from) setInputValue(format(range.from, DATE_FORMAT));
            }}
            initialFocus
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}

export default DateRangePicker;
