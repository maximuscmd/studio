
"use client"

import * as React from "react"
import { Clock } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

interface TimePickerProps {
  date?: Date;
  setDate: (date?: Date) => void;
}

export function TimePicker({ date, setDate }: TimePickerProps) {
  const [hour, setHour] = React.useState<string | undefined>(
    date ? String(date.getHours()).padStart(2, '0') : undefined
  );
  const [minute, setMinute] = React.useState<string | undefined>(
    date ? String(date.getMinutes()).padStart(2, '0') : undefined
  );

  React.useEffect(() => {
    if (date) {
        setHour(String(date.getHours()).padStart(2, '0'));
        setMinute(String(date.getMinutes()).padStart(2, '0'));
    }
  }, [date])

  const handleHourChange = (value: string) => {
    setHour(value);
    const newDate = date ? new Date(date) : new Date();
    newDate.setHours(parseInt(value, 10));
    setDate(newDate);
  }

  const handleMinuteChange = (value: string) => {
    setMinute(value);
    const newDate = date ? new Date(date) : new Date();
    newDate.setMinutes(parseInt(value, 10));
    setDate(newDate);
  }
  
  const hours = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
  const minutes = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant={"outline"}
          className={cn(
            "w-full justify-start text-left font-normal",
            !date && "text-muted-foreground"
          )}
        >
          <Clock className="mr-2 h-4 w-4" />
          {date ? `${hour}:${minute}` : <span>Pick a time</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-2">
        <div className="flex items-center gap-2">
           <Select onValueChange={handleHourChange} value={hour}>
            <SelectTrigger className="w-[80px]">
              <SelectValue placeholder="Hour" />
            </SelectTrigger>
            <SelectContent>
              {hours.map(h => <SelectItem key={h} value={h}>{h}</SelectItem>)}
            </SelectContent>
          </Select>
          <span>:</span>
          <Select onValueChange={handleMinuteChange} value={minute}>
            <SelectTrigger className="w-[80px]">
              <SelectValue placeholder="Minute" />
            </SelectTrigger>
            <SelectContent>
              {minutes.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </PopoverContent>
    </Popover>
  )
}

    