// Initials avatar circle for sidebar footer and top bar user menu.
// Derives up to two uppercase initials from the user's name.

export function Avatar({ name = '' }) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  return (
    <span className="avatar" aria-hidden="true">
      {initials || '?'}
    </span>
  );
}
