// Loading spinner and skeleton placeholder components.
// Used in buttons, session restore, and list loading states.

export function Spinner({ size = 16 }) {
  return (
    <span
      className="spinner"
      style={{ width: size, height: size }}
      role="status"
      aria-label="Loading"
    />
  );
}

export function SkeletonRows({ count = 5 }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          style={{
            height: 44,
            borderRadius: 8,
            backgroundColor: '#E2E8F0',
            opacity: 0.5
          }}
        />
      ))}
    </div>
  );
}
