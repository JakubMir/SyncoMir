import React from "react";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type {UseFormRegisterReturn, FieldError} from "react-hook-form";
import {cn} from "@/lib/utils.ts";

interface InputFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
    label: string;
    error?: FieldError;
    registration: UseFormRegisterReturn;
}

function InputField({label, error, registration, id, className, ...props }: InputFieldProps){
    const accessibleLabel = props["aria-label"] ?? (label ? undefined : props.placeholder);

    return (
        <Field>
            {label && <FieldLabel htmlFor={id}>{label}</FieldLabel>}
            <Input
                {...registration}
                {...props}
                id={id}
                aria-label={accessibleLabel}
                aria-invalid={!!error}
                className={cn(
                    error
                        ? "border-destructive focus-visible:ring-destructive"
                        : "focus-visible:ring-1 focus-visible:ring-foreground focus-visible:ring-offset-0",
                    className
                )}

            />
            {error && (
                <FieldDescription role="alert" className="text-destructive text-left">
                    {error.message}
                </FieldDescription>
            )}
        </Field>
    );
}

export default InputField;