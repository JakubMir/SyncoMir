import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Eye, EyeOff } from "lucide-react";
import type { FieldError, UseFormRegisterReturn } from "react-hook-form";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils.ts";

interface InputFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
    label: string;
    labelAction?: React.ReactNode;
    error?: FieldError;
    registration: UseFormRegisterReturn;
}

function InputField({ label, labelAction, error, registration, id, type, className, ...props }: InputFieldProps) {
    const { t } = useTranslation();
    const [showPassword, setShowPassword] = useState(false);
    const isPassword = type === "password";
    const resolvedType = isPassword && showPassword ? "text" : type;
    const accessibleLabel = props["aria-label"] ?? (label ? undefined : props.placeholder);

    return (
        <Field>
            {label && (
                labelAction ? (
                    <div className="flex items-center justify-between gap-2">
                        <FieldLabel htmlFor={id}>{label}</FieldLabel>
                        {labelAction}
                    </div>
                ) : (
                    <FieldLabel htmlFor={id}>{label}</FieldLabel>
                )
            )}
            <div className="relative">
                <Input
                    {...registration}
                    {...props}
                    id={id}
                    type={resolvedType}
                    aria-label={accessibleLabel}
                    aria-invalid={!!error}
                    className={cn(
                        error
                            ? "border-destructive focus-visible:ring-destructive"
                            : "focus-visible:ring-1 focus-visible:ring-foreground focus-visible:ring-offset-0",
                        isPassword && "pr-10 [&::-ms-reveal]:hidden [&::-ms-clear]:hidden",
                        className
                    )}
                />
                {isPassword && (
                    <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        disabled={props.disabled}
                        aria-label={showPassword ? t("common.hidePassword") : t("common.showPassword")}
                        aria-pressed={showPassword}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors rounded-sm p-0.5 cursor-pointer disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                        {showPassword ? (
                            <EyeOff className="h-4 w-4" aria-hidden="true" />
                        ) : (
                            <Eye className="h-4 w-4" aria-hidden="true" />
                        )}
                    </button>
                )}
            </div>
            {error && (
                <FieldDescription role="alert" className="text-destructive text-left">
                    {error.message}
                </FieldDescription>
            )}
        </Field>
    );
}

export default InputField;
