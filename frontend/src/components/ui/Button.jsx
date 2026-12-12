// Reusable button component supporting primary, secondary, danger, ghost variants and loading state.
// Used across forms, modals, and action toolbars.
import { Spinner } from './Spinner';

export function Button({
  variant = 'primary',
  isLoading = false,
  disabled = false,
  children,
  className = '',
  ...props
}) {
  return (
    <button
      className={`btn btn-${variant} ${className}`.trim()}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading && <Spinner size={15} />}
      {children}
    </button>
  );
}
