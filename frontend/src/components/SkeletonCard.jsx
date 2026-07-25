export default function SkeletonCard() {
  return (
    <div className="skeleton-card">
      <div className="skeleton-accent" />
      <div className="skeleton-body">
        <div className="skeleton-line title" />
        <div className="skeleton-line company" />
        <div className="skeleton-line location" />
        <div className="skeleton-line text" />
        <div className="skeleton-line text short" />
      </div>
      <div className="skeleton-actions">
        <div className="skeleton-btn" />
        <div className="skeleton-btn" />
      </div>
    </div>
  )
}