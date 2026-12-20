import { Calendar as CalendarIcon } from "lucide-react";
import { format, parseISO, startOfToday } from "date-fns";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Button } from "@/components/ui/button";

interface DatePickerProps {
    value: string | null;
    onChange: (date: string | null) => void;
    disabled?: boolean;
}

function DatePicker({ value, disabled = false, onChange }: DatePickerProps) {
    return (
        <Popover>
            <PopoverTrigger asChild>
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 gap-2 text-xs"
                    disabled={disabled}
                >
                    <CalendarIcon className="w-3.5 h-3.5" />
                    {value ? format(parseISO(value), "d. M. yyyy") : "Due date"}
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                    mode="single"
                    fixedWeeks
                    weekStartsOn={1}
                    startMonth={startOfToday()}
                    selected={value ? parseISO(value) : undefined}
                    onSelect={(date) => onChange(date ? format(date, "yyyy-MM-dd") : null)}
                    disabled={(date) => date < startOfToday()}
                />
            </PopoverContent>
        </Popover>
    );
}

export default DatePicker;