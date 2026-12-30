import './Badge.css';

const VARIANT_CLASSES = {
  default:  'badge--default',
  primary:  'badge--primary',
  success:  'badge--success',
  warning:  'badge--warning',
  danger:   'badge--danger',
  accent:   'badge--accent',
  easy:     'badge--success',
  medium:   'badge--warning',
  hard:     'badge--danger',
};

/**
 * Inline badge/label for statuses, tags, and difficulty levels.
 * variant: 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'accent' | 'easy' | 'medium' | 'hard'
 */
export default function Badge({ children, variant = 'default', className = '' }) {
  const cls = VARIANT_CLASSES[variant] || VARIANT_CLASSES.default;
  return (
    <span className={`badge ${cls}${className ? ` ${className}` : ''}`}>
      {children}
    </span>
  );
}
