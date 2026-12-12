// Reusable empty state card with icon, title, explanation, and optional primary action.
// Used in TicketList and Dashboard when no records match.

export function EmptyState({ icon: Icon, title, description, action, imageSrc = '/images/empty-tickets.jpg' }) {
  return (
    <div className="card" style={{ textAlign: 'center', padding: '48px 24px' }}>
      {imageSrc ? (
        <img src={imageSrc} alt="" className="empty-state-img" />
      ) : (
        Icon && (
          <Icon
            size={32}
            strokeWidth={1.75}
            style={{ color: 'var(--color-muted)', marginBottom: 12 }}
          />
        )
      )}
      <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 6 }}>{title}</h3>
      {description && (
        <p style={{ color: 'var(--color-muted)', marginBottom: action ? 16 : 0 }}>
          {description}
        </p>
      )}
      {action}
    </div>
  );
}
