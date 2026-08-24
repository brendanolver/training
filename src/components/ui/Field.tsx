import { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

const fieldClasses =
  "w-full rounded-xl border border-border bg-surface-inset px-3.5 h-11 text-base text-text placeholder:text-text-muted focus:border-accent focus:outline-none";

function ErrorText({ error }: { error?: string }) {
  if (!error) return null;
  return (
    <p role="alert" className="mt-1 text-sm text-danger">
      {error}
    </p>
  );
}

function Label({ htmlFor, children, required }: { htmlFor: string; children: ReactNode; required?: boolean }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium text-text">
      {children}
      {required ? <span className="text-accent"> *</span> : null}
    </label>
  );
}

export function TextField({
  label,
  name,
  error,
  required,
  ...props
}: { label: string; name: string; error?: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <Label htmlFor={name} required={required}>
        {label}
      </Label>
      <input
        id={name}
        name={name}
        required={required}
        className={fieldClasses}
        aria-invalid={!!error}
        aria-describedby={error ? `${name}-error` : undefined}
        {...props}
      />
      <ErrorText error={error} />
    </div>
  );
}

export function TextAreaField({
  label,
  name,
  error,
  required,
  ...props
}: { label: string; name: string; error?: string } & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <div>
      <Label htmlFor={name} required={required}>
        {label}
      </Label>
      <textarea
        id={name}
        name={name}
        required={required}
        className={`${fieldClasses} h-auto min-h-24 py-3`}
        aria-invalid={!!error}
        {...props}
      />
      <ErrorText error={error} />
    </div>
  );
}

export function SelectField({
  label,
  name,
  error,
  required,
  children,
  ...props
}: { label: string; name: string; error?: string; children: ReactNode } & SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div>
      <Label htmlFor={name} required={required}>
        {label}
      </Label>
      <select id={name} name={name} required={required} className={fieldClasses} {...props}>
        {children}
      </select>
      <ErrorText error={error} />
    </div>
  );
}
