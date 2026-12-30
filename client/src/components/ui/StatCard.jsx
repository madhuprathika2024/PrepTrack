import './StatCard.css';

/**
 * A metric card showing a number, label, optional icon, and optional trend.
 * trendDir: 'up' | 'down' | null
 */
export default function StatCard({
  label,
  value,
  icon: Icon,
  iconBg = 'primary',
  trend,
  trendDir,
  sublabel,
}) {
  return (
    <div className="stat-card">
      <div className="stat-card__top">
        <div className="stat-card__info">
          <span className="stat-card__label">{label}</span>
          <span className="stat-card__value">{value ?? '—'}</span>
          {sublabel && (
            <span className="stat-card__sublabel">{sublabel}</span>
          )}
        </div>
        {Icon && (
          <div className={`stat-card__icon-wrap stat-card__icon-wrap--${iconBg}`}>
            <Icon size={20} />
          </div>
        )}
      </div>
      {trend !== undefined && trend !== null && (
        <div className={`stat-card__trend stat-card__trend--${trendDir ?? 'up'}`}>
          <span>{trendDir === 'up' ? '↑' : '↓'}</span>
          <span>{trend}</span>
        </div>
      )}
    </div>
  );
}
