export default function PanelLoading() {
  return (
    <div className="stack-md">
      <div className="skeleton" style={{ width: 120, height: 12 }} />
      <div className="skeleton" style={{ width: 360, height: 38 }} />
      <div className="stats-grid">
        <div className="skeleton" style={{ height: 112, borderRadius: 13 }} />
        <div className="skeleton" style={{ height: 112, borderRadius: 13 }} />
        <div className="skeleton" style={{ height: 112, borderRadius: 13 }} />
        <div className="skeleton" style={{ height: 112, borderRadius: 13 }} />
      </div>
      <div className="skeleton" style={{ height: 360, borderRadius: 18 }} />
    </div>
  );
}
