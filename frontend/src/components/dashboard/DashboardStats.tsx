import { useCountUp } from "../../hooks/useCountUp";

/** Isolated so the count-up hook is called once per card, never in a loop body. */
function StatValue({ value }: { value: number }) {
  return <strong className="stat-value">{useCountUp(value)}</strong>;
}

interface DashboardStatsProps {
  total: number;
  ready: number;
  processing: number;
  failed: number;
}

export function DashboardStats({ total, ready, processing, failed }: DashboardStatsProps) {
  const stats = [
    {
      label: "Total Sources",
      value: total,
      note: "Uploaded documents",
      badge: "Total",
      type: "neutral",
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path>
          <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path>
        </svg>
      ),
    },
    {
      label: "Indexed & Ready",
      value: ready,
      note: "Ready for retrieval & RAG",
      badge: "Active",
      type: "success",
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
      ),
    },
    {
      label: "Processing",
      value: processing,
      note: "Chunking & embedding",
      badge: "Queue",
      type: "warning",
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="10"></circle>
          <polyline points="12 6 12 12 16 14"></polyline>
        </svg>
      ),
    },
    {
      label: "Extraction Issues",
      value: failed,
      note: "Needs attention",
      badge: "Issues",
      type: "danger",
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <polygon points="7.86 2 16.14 2 22 7.86 22 16.14 16.14 22 7.86 22 2 16.14 2 7.86 7.86 2"></polygon>
          <line x1="12" y1="8" x2="12" y2="12"></line>
          <line x1="12" y1="16" x2="12.01" y2="16"></line>
        </svg>
      ),
    },
  ];

  return (
    <section className="stats-grid" aria-label="Material overview">
      {stats.map((stat) => (
        <article className={`stat-card stat-card-${stat.type}`} key={stat.label}>
          <div className="stat-card-top">
            <span className="stat-icon-wrap">{stat.icon}</span>
            <span className={`stat-badge stat-badge-${stat.type}`}>{stat.badge}</span>
          </div>
          <StatValue value={stat.value} />
          <p className="stat-label">{stat.label}</p>
          <span className="stat-note">{stat.note}</span>
        </article>
      ))}
    </section>
  );
}
