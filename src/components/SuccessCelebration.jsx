import { useEffect, useState } from "react";
import "../styles/SuccessCelebration.css";

function SuccessCelebration({
  title,
  description,
  label = "SUCCESS",
  actionLabel,
  onAction,
}) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (!visible) {
      return undefined;
    }

    const timeoutId = window.setTimeout(() => {
      setVisible(false);
    }, 5000);

    return () => window.clearTimeout(timeoutId);
  }, [visible]);

  if (!visible) {
    return null;
  }

  return (
    <div
      className="success-celebration-overlay"
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      <div className="success-celebration-fireworks" aria-hidden="true">
        {Array.from({ length: 3 }, (_, burstIndex) => (
          <span
            className={`success-celebration-firework success-celebration-firework-${burstIndex + 1}`}
            key={`burst-${burstIndex}`}
          >
            {Array.from({ length: 8 }, (_, particleIndex) => (
              <i
                key={particleIndex}
                style={{
                  "--firework-angle": `${particleIndex * 45}deg`,
                  "--firework-delay": `${burstIndex * 180}ms`,
                }}
              />
            ))}
          </span>
        ))}
        {Array.from({ length: 16 }, (_, index) => (
          <span
            className="success-celebration-sparkle"
            key={`sparkle-${index}`}
            style={{
              left: `${(index * 43) % 100}%`,
              top: `${(index * 31) % 100}%`,
              "--sparkle-delay": `${(index % 7) * 120}ms`,
              "--sparkle-size": `${8 + ((index % 4) * 4)}px`,
            }}
          >
            ✦
          </span>
        ))}
      </div>

      <div className="success-celebration-card">
        <button
          type="button"
          className="success-celebration-close"
          aria-label="Dismiss success message"
          onClick={() => setVisible(false)}
        >
          ×
        </button>
        <div className="success-celebration-check" aria-hidden="true">
          ✓
        </div>
        <p className="success-celebration-label">{label}</p>
        <h2>{title}</h2>
        <p className="success-celebration-description">{description}</p>
        {actionLabel && onAction && (
          <button
            type="button"
            className="success-celebration-action"
            onClick={onAction}
          >
            {actionLabel}
          </button>
        )}
      </div>
    </div>
  );
}

export default SuccessCelebration;
