import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Memories from "./Memories.jsx";
import "../styles/About.css";

const About = () => {
  const navigate = useNavigate();
  const memoriesRef = useRef(null);
  const [memoriesVisible, setMemoriesVisible] = useState(
    () =>
      typeof window !== "undefined" &&
      !("IntersectionObserver" in window)
  );

  useEffect(() => {
    const memoriesSection = memoriesRef.current;

    if (!memoriesSection || !("IntersectionObserver" in window)) {
      return undefined;
    }

    const observer = new window.IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setMemoriesVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );

    observer.observe(memoriesSection);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="about-page">

      {/* Background Glow */}
      <div className="about-glow about-glow-one"></div>
      <div className="about-glow about-glow-two"></div>

      {/* Sparkles */}
      <div className="about-sparkle sparkle-a"></div>
      <div className="about-sparkle sparkle-b"></div>
      <div className="about-sparkle sparkle-c"></div>
      <div className="about-sparkle sparkle-d"></div>

      <div className="about-container">

        {/* OUR STORY */}
        <section className="about-hero">

          <div className="about-badge">
            ✦ OUR STORY
          </div>

          <h1>
            Every Great Event
            <br />
            <span>Begins With an Idea</span>
          </h1>

          <p>
            Eventora started with a simple idea: finding and organizing events
            should be easier for everyone. We bring event discovery and event
            management together, helping people find experiences they love and
            organizers bring their ideas to life.
          </p>
        </section>

        {/* MEMORIES */}
        <div
          ref={memoriesRef}
          className={`about-memories-enter ${
            memoriesVisible ? "is-visible" : ""
          }`}
        >
          <Memories />
        </div>

        {/* WHY EVENTORA */}
        <section className="why-eventora">

          <div className="section-heading">
            <span>WHY EVENTORA</span>

            <h2>
              Why choose
              <br />
              <strong>Eventora?</strong>
            </h2>

            <p>
              Discover events, book simply, and enjoy a convenient event
              management experience—all in one place.
            </p>
          </div>

          <div className="about-cards">

            <div className="about-card">
              <div className="about-card-icon">
                🔎
              </div>

              <h3>Easy Event Discovery</h3>

              <p>
                Find events that match your interests without the hassle.
              </p>

              <span className="card-number">01</span>
            </div>

            <div className="about-card">
              <div className="about-card-icon">
                🎟️
              </div>

              <h3>Simple Booking</h3>

              <p>
                Reserve your place with a straightforward booking experience.
              </p>

              <span className="card-number">02</span>
            </div>

            <div className="about-card">
              <div className="about-card-icon">
                🎉
              </div>

              <h3>Convenient Event Management</h3>

              <p>
                Keep event planning and organizer requests easy to manage.
              </p>

              <span className="card-number">03</span>
            </div>

          </div>

        </section>

        {/* EVENT CATEGORIES */}
        <section className="event-categories">

          <div className="section-heading center-heading">

            <span>EXPLORE MORE</span>

            <h2>
              Events for <strong>every interest.</strong>
            </h2>

            <p>
              Whether you love technology, music, sports or learning,
              there is always something happening on Eventora.
            </p>

          </div>

          <div className="category-list">

            <div className="category-item">
              <span>🎵</span>
              <h3>Music</h3>
            </div>

            <div className="category-item">
              <span>💻</span>
              <h3>Technology</h3>
            </div>

            <div className="category-item">
              <span>⚽</span>
              <h3>Sports</h3>
            </div>

            <div className="category-item">
              <span>🎓</span>
              <h3>Workshop</h3>
            </div>

            <div className="category-item">
              <span>🌎</span>
              <h3>Conference</h3>
            </div>

            <div className="category-item">
              <span>🎭</span>
              <h3>Cultural</h3>
            </div>

          </div>

        </section>

        {/* CTA */}
        <section className="about-cta">

          <div className="cta-content">

            <span>READY TO EXPLORE?</span>

            <h2>
              Your next great
              <br />
              <strong>experience awaits.</strong>
            </h2>

            <p>
              Discover exciting events and be part of something memorable.
            </p>

            <div className="about-cta-actions">
              <button
                className="cta-button"
                onClick={() => navigate("/events")}
              >
                Explore Events
                <span>→</span>
              </button>

              <button
                className="about-secondary-btn"
                onClick={() => navigate("/organizereq")}
              >
                Organize an Event
              </button>
            </div>

          </div>

          <div className="cta-orb orb-one"></div>
          <div className="cta-orb orb-two"></div>

        </section>

      </div>

    </div>
  );
};

export default About;