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

const DATE_INPUT_FORMAT = "dd/MM/yyyy";

export interface DatePickerProps {
  date?: Date;
  onDateChange?: (date: Date | undefined) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  id?: string;
  "aria-label"?: string;
}

export function DatePicker({
  date,
  onDateChange,
  placeholder = "DD/MM/YYYY",
  className,
  disabled,
  id,
  "aria-label": ariaLabel,
}: DatePickerProps) {
  const [open, setOpen] = React.useState(false);
  const [inputValue, setInputValue] = React.useState(
    date && isValid(date) ? format(date, DATE_INPUT_FORMAT) : ""
  );
  const [month, setMonth] = React.useState<Date>(date ?? new Date());
  const [hasError, setHasError] = React.useState(false);

  React.useEffect(() => {
    if (date && isValid(date)) {
      setInputValue(format(date, DATE_INPUT_FORMAT));
      setMonth(date);
      setHasError(false);
    } else if (!date) {
      setInputValue("");
    }
  }, [date]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value);
    if (hasError) setHasError(false);
  };

  const handleInputBlur = () => {
    const trimmed = inputValue.trim();
    if (!trimmed) {
      setHasError(false);
      onDateChange?.(undefined);
      return;
    }

    const parsed = parse(trimmed, DATE_INPUT_FORMAT, new Date());
    if (isValid(parsed)) {
      setHasError(false);
      setInputValue(format(parsed, DATE_INPUT_FORMAT));
      setMonth(parsed);
      onDateChange?.(parsed);
    } else {
      setHasError(true);
    }
  };

  const handleSelect = (selected: Date | undefined) => {
    setHasError(false);
    if (selected && isValid(selected)) {
      setInputValue(format(selected, DATE_INPUT_FORMAT));
      setMonth(selected);
    } else {
      setInputValue("");
    }
    onDateChange?.(selected);
    setOpen(false);
  };

  return (
    <div className={cn("relative", className)}>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        value={inputValue}
        onChange={handleInputChange}
        onBlur={handleInputBlur}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            handleInputBlur();
          }
        }}
        placeholder={placeholder}
        disabled={disabled}
        aria-label={ariaLabel}
        aria-invalid={hasError || undefined}
        aria-describedby={hasError ? `${id ?? "date-picker"}-error` : undefined}
        className={cn(
          "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 pr-10 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
          hasError && "border-destructive focus-visible:ring-destructive"
        )}
      />
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            disabled={disabled}
            aria-label="Open calendar"
            className="absolute right-0 top-0 h-10 w-10"
          >
            <CalendarIcon className="h-4 w-4" aria-hidden="true" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            selected={date}
            month={month}
            onMonthChange={setMonth}
            onSelect={handleSelect}
            initialFocus
          />
        </PopoverContent>
      </Popover>
      {hasError && (
        <p
          id={`${id ?? "date-picker"}-error`}
          role="alert"
          className="mt-1 text-xs text-destructive"
        >
          Please enter a valid date in DD/MM/YYYY format.
        </p>
      )}
    </div>
  );
}

export default DatePicker;
