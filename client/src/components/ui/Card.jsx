import './Card.css';

/**
 * Base card container with consistent shadow and border.
 * Usage: <Card className="custom-class">...</Card>
 */
export default function Card({ children, className = '', style, onClick }) {
  return (
    <div
      className={`card${className ? ` ${className}` : ''}`}
      style={style}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
    >
      {children}
    </div>
  );
}
