export interface BarItem {
  key: string;
  label: string;
  value: number;
  formatted?: string;
}

export function BarChart({
  title,
  items,
  emptyText = 'No data available yet.',
}: {
  title: string;
  items: BarItem[];
  emptyText?: string;
}) {
  const maxVal = Math.max(1, ...items.map((i) => i.value));

  return (
    <div className="card" style={{ padding: 18, minWidth: 0 }}>
      <h3 style={{ fontSize: 15, fontWeight: 500, marginBottom: 14, color: 'var(--color-ink)' }}>
        {title}
      </h3>
      {items.length === 0 ? (
        <div style={{ fontSize: 13, color: 'rgba(18,23,24,0.5)', padding: '24px 0' }}>
          {emptyText}
        </div>
      ) : (
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            gap: 10,
            height: 180,
            paddingTop: 22,
            borderBottom: '1px solid rgba(18,23,24,0.1)',
          }}
        >
          {items.map((item) => {
            const pct = Math.max(4, Math.round((item.value / maxVal) * 100));
            return (
              <div
                key={item.key}
                style={{
                  flex: '1 1 0',
                  minWidth: 0,
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'flex-end',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 600,
                    color: 'rgba(18,23,24,0.75)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    maxWidth: '100%',
                  }}
                  title={item.formatted ?? String(item.value)}
                >
                  {item.formatted ?? item.value}
                </span>
                <div
                  style={{
                    width: '70%',
                    maxWidth: 44,
                    height: `${pct}%`,
                    background: 'var(--color-honey)',
                    border: '1px solid rgba(18,23,24,0.16)',
                    borderRadius: '6px 6px 0 0',
                    transition: 'height 0.25s ease',
                  }}
                />
                <span
                  style={{
                    fontSize: 11,
                    color: 'rgba(18,23,24,0.6)',
                    paddingBottom: 4,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {item.label}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function HorizontalBarChart({
  title,
  items,
  emptyText = 'No department data yet.',
}: {
  title: string;
  items: BarItem[];
  emptyText?: string;
}) {
  const maxVal = Math.max(1, ...items.map((i) => i.value));

  return (
    <div className="card" style={{ padding: 18, minWidth: 0 }}>
      <h3 style={{ fontSize: 15, fontWeight: 500, marginBottom: 14, color: 'var(--color-ink)' }}>
        {title}
      </h3>
      {items.length === 0 ? (
        <div style={{ fontSize: 13, color: 'rgba(18,23,24,0.5)', padding: '24px 0' }}>
          {emptyText}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {items.map((item) => {
            const pct = Math.max(3, Math.round((item.value / maxVal) * 100));
            return (
              <div key={item.key} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: 13,
                    gap: 8,
                  }}
                >
                  <span style={{ fontWeight: 500 }}>{item.label}</span>
                  <strong>{item.formatted ?? item.value}</strong>
                </div>
                <div
                  style={{
                    height: 10,
                    background: 'var(--color-linen)',
                    borderRadius: 999,
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: `${pct}%`,
                      height: '100%',
                      background: 'var(--color-ink)',
                      borderRadius: 999,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export interface StackedItem {
  key: string;
  label: string;
  segments: Array<{ key: string; label: string; value: number; color: string }>;
}

export function StackedBarChart({
  title,
  items,
}: {
  title: string;
  items: StackedItem[];
}) {
  const maxTotal = Math.max(
    1,
    ...items.map((i) => i.segments.reduce((s, seg) => s + seg.value, 0))
  );

  const legend = items[0]?.segments ?? [];

  return (
    <div className="card" style={{ padding: 18, minWidth: 0 }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 8,
          marginBottom: 14,
        }}
      >
        <h3 style={{ fontSize: 15, fontWeight: 500, color: 'var(--color-ink)', margin: 0 }}>
          {title}
        </h3>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', fontSize: 12 }}>
          {legend.map((l) => (
            <span key={l.key} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <span
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: 3,
                  background: l.color,
                  display: 'inline-block',
                }}
              />
              {l.label}
            </span>
          ))}
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          gap: 10,
          height: 170,
          paddingTop: 18,
          borderBottom: '1px solid rgba(18,23,24,0.1)',
        }}
      >
        {items.map((item) => {
          const total = item.segments.reduce((s, seg) => s + seg.value, 0);
          return (
            <div
              key={item.key}
              style={{
                flex: '1 1 0',
                minWidth: 0,
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'flex-end',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <span style={{ fontSize: 11, fontWeight: 600, color: 'rgba(18,23,24,0.7)' }}>
                {total}
              </span>
              <div
                style={{
                  width: '72%',
                  maxWidth: 40,
                  height: `${Math.max(4, Math.round((total / maxTotal) * 100))}%`,
                  display: 'flex',
                  flexDirection: 'column-reverse',
                  overflow: 'hidden',
                  borderRadius: '6px 6px 0 0',
                  background: 'var(--color-linen)',
                }}
              >
                {total > 0 &&
                  item.segments.map((seg) =>
                    seg.value > 0 ? (
                      <div
                        key={seg.key}
                        title={`${seg.label}: ${seg.value}`}
                        style={{
                          height: `${(seg.value / total) * 100}%`,
                          background: seg.color,
                        }}
                      />
                    ) : null
                  )}
              </div>
              <span style={{ fontSize: 11, color: 'rgba(18,23,24,0.6)', paddingBottom: 4 }}>
                {item.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
