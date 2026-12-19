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
          <label htmlFor={inputId} className="block text-xs font-medium tracking-wide text-[#4A524E]">
            {label}
          </label>
        ) : null}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={error ? "true" : undefined}
          aria-describedby={error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined}
          className={cn(
            "w-full h-10 rounded-md border bg-[#FFFFFF] px-3 text-sm text-[#171B19] placeholder:text-[#5B645F] transition-colors duration-150",
            error
              ? "border-[#9E342D] focus:border-[#9E342D]"
              : "border-[#E2DFD7] hover:border-[#CCC8BD] focus:border-[#183D32]",
            "disabled:bg-[#EFEDE7] disabled:text-[#5B645F] disabled:cursor-not-allowed",
            className,
          )}
          {...props}
        />
        {error ? (
          <p id={`${inputId}-error`} className="text-xs text-[#9E342D]">
            {error}
          </p>
        ) : hint ? (
          <p id={`${inputId}-hint`} className="text-xs text-[#5B645F]">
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
          <label htmlFor={inputId} className="block text-xs font-medium tracking-wide text-[#4A524E]">
            {label}
          </label>
        ) : null}
        <textarea
          ref={ref}
          id={inputId}
          aria-invalid={error ? "true" : undefined}
          className={cn(
            "w-full min-h-[88px] rounded-md border bg-[#FFFFFF] px-3 py-2.5 text-sm text-[#171B19] placeholder:text-[#5B645F] transition-colors duration-150",
            error
              ? "border-[#9E342D] focus:border-[#9E342D]"
              : "border-[#E2DFD7] hover:border-[#CCC8BD] focus:border-[#183D32]",
            className,
          )}
          {...props}
        />
        {error ? (
          <p className="text-xs text-[#9E342D]">{error}</p>
        ) : hint ? (
          <p className="text-xs text-[#5B645F]">{hint}</p>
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
          "w-full h-10 rounded-md border bg-[#FFFFFF] px-3 text-sm text-[#171B19] transition-colors duration-150",
          error
            ? "border-[#9E342D] focus:border-[#9E342D]"
            : "border-[#E2DFD7] hover:border-[#CCC8BD] focus:border-[#183D32]",
          "disabled:bg-[#EFEDE7] disabled:text-[#5B645F] disabled:cursor-not-allowed",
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
          <label htmlFor={selectId} className="block text-xs font-medium tracking-wide text-[#4A524E]">
            {label}
          </label>
        ) : null}
        {selectEl}
        {error ? (
          <p className="text-xs text-[#9E342D]">{error}</p>
        ) : hint ? (
          <p className="text-xs text-[#5B645F]">{hint}</p>
        ) : null}
      </div>
    );
  },
);
NativeSelect.displayName = "NativeSelect";
