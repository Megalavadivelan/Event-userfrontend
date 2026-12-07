import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/Hero.css";
import hero from "../assets/hero.jpg";
import eventHero from "../assets/hero-event.png";
import purpleEventHero from "../assets/hero-event-purple.png";
import eventoraLogo from "../assets/eventora-logo.png";

const heroSlides = [
  {
    src: hero,
    alt: "Event Management",
    shapeClass: "hero-image-shape-one",
  },
  {
    src: eventHero,
    alt: "Audience watching a live event",
    shapeClass: "hero-image-shape-two",
  },
  {
    src: purpleEventHero,
    alt: "Audience at a purple-lit event",
    shapeClass: "hero-image-shape-three",
  },
  {
    src: eventoraLogo,
    alt: "Eventora logo",
    className: "hero-image-logo",
    shapeClass: "hero-image-shape-four",
  },
];

function Hero() {
  const navigate = useNavigate();
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [turningImageIndex, setTurningImageIndex] = useState(null);
  const activeImageIndexRef = useRef(0);
  const turnTimeoutRef = useRef(null);

  useEffect(() => {
    const imageInterval = window.setInterval(() => {
      const previousIndex = activeImageIndexRef.current;
      const nextIndex = (previousIndex + 1) % heroSlides.length;

      activeImageIndexRef.current = nextIndex;
      setTurningImageIndex(previousIndex);
      setActiveImageIndex(nextIndex);

      if (turnTimeoutRef.current) {
        window.clearTimeout(turnTimeoutRef.current);
      }

      turnTimeoutRef.current = window.setTimeout(() => {
        setTurningImageIndex(null);
      }, 850);
    }, 3000);

    return () => {
      window.clearInterval(imageInterval);

      if (turnTimeoutRef.current) {
        window.clearTimeout(turnTimeoutRef.current);
      }
    };
  }, []);

  return (
    <section className="hero">

      {/* Background Sparkles */}
      <div className="hero-sparkle hero-sparkle-1"></div>
      <div className="hero-sparkle hero-sparkle-2"></div>
      <div className="hero-sparkle hero-sparkle-3"></div>
      <div className="hero-sparkle hero-sparkle-4"></div>
      <div className="hero-sparkle hero-sparkle-5"></div>

      {/* Left Content */}
      <div className="hero-content">

        <div className="hero-small-title">
          ✦ EVENTORA
        </div>

        <h1>
          Discover.
          <br />
          <span>Connect.</span>
          <br />
          Celebrate.
        </h1>

        <p>
          Discover amazing events, register easily, and create
          unforgettable experiences — all in one place.
        </p>

        {/* Buttons */}
        <div className="hero-buttons">

          <button
            className="explore-btn"
            onClick={() => navigate("/events")}
          >
            <span>Explore Events</span>
            <span className="button-arrow">→</span>
          </button>

          <button
            className="organize-btn"
            onClick={() => navigate("/organizereq")}
          >
            <span>Organize Events</span>
            <span className="button-arrow">+</span>
          </button>

        </div>

        {/* Small Stats */}
        

      </div>

      {/* Right Image */}
      <div className="hero-image-wrapper">

        

        <div
          className={`hero-image-card ${heroSlides[activeImageIndex].shapeClass} ${
            activeImageIndex === 3 ? "hero-image-card-logo" : ""
          }`}
        >

          {heroSlides.map((slide, index) => (
            <img
              key={slide.src}
              src={slide.src}
              alt={activeImageIndex === index ? slide.alt : ""}
              aria-hidden={activeImageIndex !== index}
              className={[
                "hero-image",
                activeImageIndex === index ? "is-active" : "",
                turningImageIndex === index ? "is-turning-away" : "",
                slide.className || "",
              ]
                .filter(Boolean)
                .join(" ")}
            />
          ))}

          <div className="hero-image-overlay"></div>

        
          <div className="hero-floating-card">
            <div className="floating-icon">
              ✨
            </div>

            <div>
              <span>Discover</span>
              <strong>Something Amazing</strong>
            </div>
          </div>

        </div>

        {/* Decorative Circle */}
        <div className="hero-circle"></div>

      </div>

    </section>
  );
}

export default Hero;