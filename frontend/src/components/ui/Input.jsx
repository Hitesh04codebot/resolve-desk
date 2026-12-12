// Reusable form input with label, helper text, and aria-describedby error message.
// Used with react-hook-form register() across auth, ticket, and admin forms.
import { forwardRef } from 'react';

export const Input = forwardRef(function Input(
  { label, id, helper, error, ...props },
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
      <input
        ref={ref}
        id={id}
        className="form-input"
        aria-invalid={Boolean(error)}
        aria-describedby={errorId}
        {...props}
      />
      {helper && !error && <span className="form-helper">{helper}</span>}
      {error && (
        <span id={errorId} className="form-error" role="alert" aria-live="polite">
          {error}
        </span>
      )}
    </div>
  );
});
