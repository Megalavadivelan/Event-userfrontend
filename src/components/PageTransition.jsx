function PageTransition() {
  return (
    <div
      className="login-launch-overlay page-transition-overlay"
      aria-hidden="true"
    >
      <div className="page-transition-sparkles">
        {Array.from({ length: 18 }, (_, index) => (
          <span
            className="page-transition-sparkle"
            key={index}
            style={{
              left: `${(index * 37) % 101}%`,
              top: `${10 + ((index * 29) % 80)}%`,
              "--sparkle-x": `${70 + ((index * 17) % 150)}px`,
              "--sparkle-y": `${-100 + ((index * 31) % 201)}px`,
              "--sparkle-delay": `${(index % 6) * 35}ms`,
              "--sparkle-size": `${10 + ((index * 7) % 12)}px`,
            }}
          >
            ✦
          </span>
        ))}
      </div>
      <div className="login-rocket-flight">
        <span className="login-rocket-trail"></span>
        <span className="login-rocket">🚀</span>
      </div>
      <div className="login-rocket-flight login-rocket-flight-reverse">
        <span className="login-rocket-trail"></span>
        <span className="login-rocket">🚀</span>
      </div>
    </div>
  );
}

export default PageTransition;
