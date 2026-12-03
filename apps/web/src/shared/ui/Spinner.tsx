export function Spinner({ size = 26 }: { size?: number }) {
  return <div className="spinner" style={{ width: size, height: size }} aria-label="Đang tải" />;
}

export function Loading({ text = 'Đang tải...' }: { text?: string }) {
  return (
    <div className="loading">
      <Spinner />
      {text}
    </div>
  );
}

export function FullPageSpinner() {
  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}>
      <Spinner size={34} />
    </div>
  );
}
