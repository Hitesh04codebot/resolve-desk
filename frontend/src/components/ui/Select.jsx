// Reusable select dropdown with label, helper text, and error message.
// Used in ticket creation, filters, and admin forms.
import { forwardRef } from 'react';

export const Select = forwardRef(function Select(
  { label, id, helper, error, children, ...props },
  ref
) {
  const errorId = error ? `${id}-error` : undefined;
  return (
    <div className="form-field">
      {label && (
        <label className="form-label" htmlFor={id}>
          {label}
        </label>
      )}
      <select
        ref={ref}
        id={id}
        className="form-select"
        aria-invalid={Boolean(error)}
        aria-describedby={errorId}
        {...props}
      >
        {children}
      </select>
      {helper && !error && <span className="form-helper">{helper}</span>}
      {error && (
        <span id={errorId} className="form-error" role="alert" aria-live="polite">
          {error}
        </span>
      )}
    </div>
  );
});
