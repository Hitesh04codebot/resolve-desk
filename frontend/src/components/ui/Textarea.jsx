// Reusable textarea with label, helper text, and error message.
// Used in ticket description and comment/note forms.
import { forwardRef } from 'react';

export const Textarea = forwardRef(function Textarea(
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
      <textarea
        ref={ref}
        id={id}
        className="form-textarea"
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
