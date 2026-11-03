export default function ListingLoading() {
  return (
    <div className="page-shell-sm">
      <div className="container">
        <div className="skeleton" style={{ width: 260, height: 12, marginBottom: 22 }} />
        <div className="skeleton" style={{ width: "min(690px, 90%)", height: 50, marginBottom: 14 }} />
        <div className="skeleton" style={{ width: "min(450px, 70%)", height: 18, marginBottom: 28 }} />
        <div className="listing-gallery-layout">
          <div className="skeleton" style={{ aspectRatio: "16 / 10", borderRadius: 18 }} />
          <div className="stack-sm">
            <div className="skeleton" style={{ height: 280, borderRadius: 16 }} />
            <div className="skeleton" style={{ height: 120, borderRadius: 14 }} />
          </div>
        </div>
      </div>
    </div>
  );
}
