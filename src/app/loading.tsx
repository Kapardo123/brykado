export default function Loading() {
  return (
    <div className="page-shell">
      <div className="container">
        <div className="skeleton" style={{ width: 180, height: 14, marginBottom: 18 }} />
        <div className="skeleton" style={{ width: "min(520px, 90%)", height: 48, marginBottom: 13 }} />
        <div className="skeleton" style={{ width: "min(680px, 100%)", height: 18, marginBottom: 36 }} />
        <div className="grid-4">
          <div className="skeleton skeleton-card" />
          <div className="skeleton skeleton-card" />
          <div className="skeleton skeleton-card" />
          <div className="skeleton skeleton-card" />
        </div>
      </div>
    </div>
  );
}
