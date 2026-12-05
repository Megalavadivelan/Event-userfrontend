import { useState } from "react";

const FLIGHT_PATHS = [
  {
    startX: "-12vw",
    startY: "14vh",
    endX: "115vw",
    endY: "-115vh",
    rotation: "0deg",
  },
  {
    startX: "12vw",
    startY: "14vh",
    endX: "-115vw",
    endY: "-115vh",
    rotation: "-90deg",
  },
  {
    startX: "-12vw",
    startY: "-115vh",
    endX: "115vw",
    endY: "115vh",
    rotation: "90deg",
  },
  {
    startX: "12vw",
    startY: "-115vh",
    endX: "-115vw",
    endY: "115vh",
    rotation: "180deg",
  },
  {
    startX: "-12vw",
    startY: "-50vh",
    endX: "115vw",
    endY: "-15vh",
    rotation: "45deg",
  },
  {
    startX: "12vw",
    startY: "-75vh",
    endX: "-115vw",
    endY: "-40vh",
    rotation: "-135deg",
  },
  {
    startX: "0",
    startY: "115vh",
    endX: "0",
    endY: "-115vh",
    rotation: "-45deg",
  },
  {
    startX: "0",
    startY: "-115vh",
    endX: "0",
    endY: "115vh",
    rotation: "135deg",
  },
];

function PageTransition() {
  const [flightPaths] = useState(() => {
    const firstIndex = Math.floor(Math.random() * FLIGHT_PATHS.length);
    let secondIndex = Math.floor(Math.random() * (FLIGHT_PATHS.length - 1));

    if (secondIndex >= firstIndex) {
      secondIndex += 1;
    }

    return [FLIGHT_PATHS[firstIndex], FLIGHT_PATHS[secondIndex]];
  });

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
      {flightPaths.map((flightPath, index) => (
        <div
          className="login-rocket-flight"
          key={`${flightPath.startX}-${flightPath.startY}`}
          style={{
            "--rocket-start-x": flightPath.startX,
            "--rocket-start-y": flightPath.startY,
            "--rocket-end-x": flightPath.endX,
            "--rocket-end-y": flightPath.endY,
            "--rocket-rotation": flightPath.rotation,
            "--rocket-delay": `${index * 160}ms`,
          }}
        >
          <span className="login-rocket-trail"></span>
          <span className="login-rocket">🚀</span>
        </div>
      ))}
    </div>
  );
}

export default PageTransition;
