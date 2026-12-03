export default function AppLoading() {
  return (
    <div aria-busy="true" aria-label="Loading page">
      <div className="skeleton skeleton-line short" />
      <div className="skeleton skeleton-title" />
      <div className="stat-grid">
        {[0, 1, 2, 3].map((item) => (
          <div className="stat-card" key={item}>
            <div className="skeleton skeleton-line short" />
            <div className="skeleton skeleton-value" />
            <div className="skeleton skeleton-line" />
          </div>
        ))}
      </div>
      <div className="panel">
        <div className="skeleton skeleton-line short" />
        <div className="skeleton skeleton-block" />
      </div>
    </div>
  );
}
