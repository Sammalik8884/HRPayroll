import { forwardRef, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';

interface FieldProps {
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  children: ReactNode;
}

export function Field({ label, required, error, hint, children }: FieldProps) {
  return (
    <div className="ui-field">
      <label className="ui-label">
        <span>{label}</span>
        {required && <span style={{ color: '#dc2626' }}>*</span>}
      </label>
      {children}
      {error ? <span className="ui-field-err">{error}</span> : hint ? <span className="ui-field-hint">{hint}</span> : null}
    </div>
  );
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { hasError?: boolean }>(
  ({ hasError, className = '', ...rest }, ref) => (
    <input ref={ref} className={`ui-input ${hasError ? 'ui-input-err' : ''} ${className}`} {...rest} />
  )
);
Input.displayName = 'Input';

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & { hasError?: boolean }>(
  ({ hasError, className = '', children, ...rest }, ref) => (
    <select ref={ref} className={`ui-select ${hasError ? 'ui-input-err' : ''} ${className}`} {...rest}>
      {children}
    </select>
  )
);
Select.displayName = 'Select';

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & { hasError?: boolean }>(
  ({ hasError, className = '', ...rest }, ref) => (
    <textarea ref={ref} className={`ui-textarea ${hasError ? 'ui-input-err' : ''} ${className}`} {...rest} />
  )
);
Textarea.displayName = 'Textarea';

export function FormGrid({ cols = 2, children }: { cols?: 1 | 2 | 3; children: ReactNode }) {
  return <div className={`ui-form-grid ui-form-grid-${cols}`}>{children}</div>;
}
