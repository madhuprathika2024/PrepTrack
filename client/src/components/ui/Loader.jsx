import './Loader.css';

/**
 * Page-level loading indicator.
 * size: 'sm' | 'md' | 'lg'
 */
export default function Loader({ size = 'md', label = 'Loading…' }) {
  return (
    <div className={`loader loader--${size}`} role="status" aria-label={label}>
      <div className="loader__ring" aria-hidden="true" />
      {size !== 'sm' && (
        <span className="loader__label">{label}</span>
      )}
    </div>
  );
}

/**
 * Full-page centered loader.
 */
export function PageLoader() {
  return (
    <div className="page-loader">
      <Loader size="lg" />
    </div>
  );
}

/**
 * Skeleton shimmer block for loading states.
 */
export function Skeleton({ width = '100%', height = 16, borderRadius = 6 }) {
  return (
    <div
      className="skeleton"
      style={{ width, height, borderRadius }}
      aria-hidden="true"
    />
  );
}
