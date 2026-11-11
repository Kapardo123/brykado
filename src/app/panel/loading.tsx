export default function PanelLoading() {
  return (
    <div className="dashboard-stack">
      <div className="skeleton" style={{ height: 190, borderRadius: 20 }} />
      <div className="dashboard-metrics">
        <div className="skeleton" style={{ height: 104, borderRadius: 14 }} />
        <div className="skeleton" style={{ height: 104, borderRadius: 14 }} />
        <div className="skeleton" style={{ height: 104, borderRadius: 14 }} />
        <div className="skeleton" style={{ height: 104, borderRadius: 14 }} />
      </div>
      <div className="skeleton" style={{ height: 280, borderRadius: 16 }} />
      <div className="skeleton" style={{ height: 220, borderRadius: 16 }} />
    </div>
  );
}
