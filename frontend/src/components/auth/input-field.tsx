import React from "react";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type {UseFormRegisterReturn, FieldError} from "react-hook-form";

interface InputFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
    label: string;
    error?: FieldError;
    registration: UseFormRegisterReturn;
}

function InputField({label, error, registration, id, ...props }: InputFieldProps){
    return (
        <Field>
            <FieldLabel htmlFor={id}>{label}</FieldLabel>
            <Input
                {...registration}
                {...props}
                id={id}
                aria-invalid={!!error}
                className={error ? "border-destructive focus-visible:ring-destructive" : ""}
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