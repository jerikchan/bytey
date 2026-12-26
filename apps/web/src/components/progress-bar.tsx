export function bar(v: number, m: number) {
  return (
    <div className="track">
      <div style={{ width: Math.min((v / m) * 100, 100) + "%" }} />
    </div>
  );
}
