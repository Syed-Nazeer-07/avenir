import React from "react";
import { cn } from "@/lib/utils/cn";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, hint, id, ...props }, ref) => {
    const generatedId = React.useId();
    const inputId = id ?? generatedId;

    return (
      <div className="w-full space-y-1.5">
        {label ? (
          <label htmlFor={inputId} className="block text-[13px] font-semibold text-ink-secondary">
            {label}
          </label>
        ) : null}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={error ? "true" : undefined}
          aria-describedby={error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined}
          className={cn(
            "w-full h-11 rounded-lg border bg-white px-3 text-sm text-ink placeholder:text-ink-muted transition-colors duration-150",
            error
              ? "border-[#9E342D] focus:border-[#9E342D]"
              : "border-hairline hover:border-hairline-strong focus:border-accent",
            "disabled:bg-subtle disabled:text-ink-muted disabled:cursor-not-allowed",
            className,
          )}
          {...props}
        />
        {error ? (
          <p id={`${inputId}-error`} className="text-xs text-[#9E342D]">
            {error}
          </p>
        ) : hint ? (
          <p id={`${inputId}-hint`} className="text-xs text-ink-muted">
            {hint}
          </p>
        ) : null}
      </div>
    );
  },
);
Input.displayName = "Input";

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, error, hint, id, ...props }, ref) => {
    const generatedId = React.useId();
    const inputId = id ?? generatedId;

    return (
      <div className="w-full space-y-1.5">
        {label ? (
          <label htmlFor={inputId} className="block text-[13px] font-semibold text-ink-secondary">
            {label}
          </label>
        ) : null}
        <textarea
          ref={ref}
          id={inputId}
          aria-invalid={error ? "true" : undefined}
          className={cn(
            "w-full min-h-[88px] rounded-lg border bg-white px-3 py-2.5 text-sm text-ink placeholder:text-ink-muted transition-colors duration-150",
            error
              ? "border-[#9E342D] focus:border-[#9E342D]"
              : "border-hairline hover:border-hairline-strong focus:border-accent",
            className,
          )}
          {...props}
        />
        {error ? (
          <p className="text-xs text-[#9E342D]">{error}</p>
        ) : hint ? (
          <p className="text-xs text-ink-muted">{hint}</p>
        ) : null}
      </div>
    );
  },
);
Textarea.displayName = "Textarea";

export interface NativeSelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export const NativeSelect = React.forwardRef<HTMLSelectElement, NativeSelectProps>(
  ({ className, label, error, hint, id, children, ...props }, ref) => {
    const generatedId = React.useId();
    const selectId = id ?? generatedId;

    const selectEl = (
      <select
        ref={ref}
        id={selectId}
        aria-invalid={error ? "true" : undefined}
        className={cn(
          "w-full h-11 rounded-lg border bg-white px-3 text-sm text-ink transition-colors duration-150",
          error
            ? "border-[#9E342D] focus:border-[#9E342D]"
            : "border-hairline hover:border-hairline-strong focus:border-accent",
          "disabled:bg-subtle disabled:text-ink-muted disabled:cursor-not-allowed",
          className,
        )}
        {...props}
      >
        {children}
      </select>
    );

    if (!label && !error && !hint) {
      return selectEl;
    }

    return (
      <div className="w-full space-y-1.5">
        {label ? (
          <label htmlFor={selectId} className="block text-[13px] font-semibold text-ink-secondary">
            {label}
          </label>
        ) : null}
        {selectEl}
        {error ? (
          <p className="text-xs text-[#9E342D]">{error}</p>
        ) : hint ? (
          <p className="text-xs text-ink-muted">{hint}</p>
        ) : null}
      </div>
    );
  },
);
NativeSelect.displayName = "NativeSelect";
