import { useEffect, useRef, useState } from "react";
import "../styles/Memories.css";

const memories = [
  {
    src: new URL("../assets/memories/memory-01.jpeg", import.meta.url).href,
    alt: "Children's school event on a decorated stage",
  },
  {
    src: new URL("../assets/memories/memory-02.jpeg", import.meta.url).href,
    alt: "Group dance performance under blue stage lights",
  },
  {
    src: new URL("../assets/memories/memory-03.jpeg", import.meta.url).href,
    alt: "Classical dancer performing under purple lights",
  },
  {
    src: new URL("../assets/memories/memory-04.jpeg", import.meta.url).href,
    alt: "Corporate conference hall prepared for an event",
  },
  {
    src: new URL("../assets/memories/memory-05.jpeg", import.meta.url).href,
    alt: "Audience attending a colorful conference",
  },
  {
    src: new URL("../assets/memories/memory-06.jpeg", import.meta.url).href,
    alt: "Concert crowd enjoying a live music performance",
  },
  {
    src: new URL("../assets/memories/memory-07.jpeg", import.meta.url).href,
    alt: "Audience seated in an auditorium",
  },
  {
    src: new URL("../assets/memories/memory-08.jpeg", import.meta.url).href,
    alt: "Speaker presenting to an audience",
  },
  {
    src: new URL("../assets/memories/memory-09.png", import.meta.url).href,
    alt: "Audience at a healthcare conference",
  },
  {
    src: new URL("../assets/memories/memory-10.png", import.meta.url).href,
    alt: "Corporate event hall with a large stage",
  },
  {
    src: new URL("../assets/memories/memory-11.png", import.meta.url).href,
    alt: "Crowd at a purple-lit music concert",
  },
  {
    src: new URL("../assets/memories/memory-12.png", import.meta.url).href,
    alt: "Festival crowd watching a colorful stage show",
  },
  {
    src: new URL("../assets/memories/memory-13.png", import.meta.url).href,
    alt: "Traditional dance performance on stage",
  },
  {
    src: new URL("../assets/memories/memory-14.png", import.meta.url).href,
    alt: "Dancers performing under warm stage lights",
  },
];

const memoryColumns = [
  memories.slice(0, 5),
  memories.slice(5, 10),
  memories.slice(10),
];

function Memories({ title = "Memories together." }) {
  const [titleStart, ...titleEnd] = title.split(" ");
  const sectionRef = useRef(null);
  const [isVisible, setIsVisible] = useState(
    () =>
      typeof window !== "undefined" &&
      !("IntersectionObserver" in window)
  );

  useEffect(() => {
    const section = sectionRef.current;

    if (!section || !("IntersectionObserver" in window)) {
      return undefined;
    }

    const observer = new window.IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) {
          return;
        }

        setIsVisible(true);
        observer.unobserve(entry.target);
      },
      { threshold: 0.1 }
    );

    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={sectionRef}
      className={`memories-section about-memories-enter ${
        isVisible ? "is-visible" : ""
      }`}
      aria-labelledby="memories-heading"
    >
      <div className="memories-heading">
        <span className="memories-eyebrow">EVENTORA MOMENTS</span>
        <h2 id="memories-heading">
          {titleStart} <strong>{titleEnd.join(" ")}</strong>
        </h2>
        <p>
          A glimpse of the gatherings, performances and experiences that bring
          our community together.
        </p>
      </div>

      <div className="memories-columns">
        {memoryColumns.map((column, columnIndex) => {
          const renderMemory = (memory, imageIndex, isDuplicate = false) => (
            <figure
              className="memory-photo-card"
              key={`${memory.src}-${imageIndex}`}
            >
              <img
                src={memory.src}
                alt={isDuplicate ? "" : memory.alt}
                loading="lazy"
                decoding="async"
              />
            </figure>
          );

          return (
            <div
              className="memory-column-viewport"
              key={`memory-column-${columnIndex}`}
              style={{ "--memory-duration": `${column.length * 8}s` }}
              role="region"
              aria-roledescription="vertical carousel"
              aria-label={`Memories column ${columnIndex + 1}`}
              tabIndex={0}
            >
              <div
                className={`memories-track ${
                  columnIndex === 1 ? "memories-track-reverse" : ""
                }`}
              >
                <div className="memory-set">
                  {column.map((memory, imageIndex) =>
                    renderMemory(memory, imageIndex)
                  )}
                </div>
                <div className="memory-set" aria-hidden="true">
                  {column.map((memory, imageIndex) =>
                    renderMemory(memory, imageIndex, true)
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default Memories;
