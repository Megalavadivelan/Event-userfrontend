import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import Memories from "./Memories.jsx";
import TicketAvailability from "./TicketAvailability.jsx";
import { getAllEvents } from "../services/eventApi.js";
import {
  formatEventDateInKolkata,
  getMillisecondsUntilNextKolkataMidnight,
  getUpcomingEvents,
} from "../utils/upcomingEvents.js";
import { formatEventPrice } from "../utils/eventPrice.js";
import "../styles/HomeHighlights.css";

function HomeHighlights() {
  const navigate = useNavigate();
  const eventsSectionRef = useRef(null);
  const organizersSectionRef = useRef(null);

  const [events, setEvents] = useState([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [eventsError, setEventsError] = useState("");
  const [eventsRefresh, setEventsRefresh] = useState(0);
  const [comments, setComments] = useState([]);
  const [commentsLoading, setCommentsLoading] = useState(true);
  const [commentsError, setCommentsError] = useState("");
  const [commentsRetry, setCommentsRetry] = useState(0);
  const [eventsSectionVisible, setEventsSectionVisible] =
    useState(
      () =>
        typeof window !== "undefined" &&
        !("IntersectionObserver" in window)
    );
  const [organizersSectionVisible, setOrganizersSectionVisible] =
    useState(
      () =>
        typeof window !== "undefined" &&
        !("IntersectionObserver" in window)
    );

  useEffect(() => {
    if (!("IntersectionObserver" in window)) {
      return undefined;
    }

    const observer = new window.IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) {
            return;
          }

          if (entry.target === eventsSectionRef.current) {
            setEventsSectionVisible(true);
          }

          if (entry.target === organizersSectionRef.current) {
            setOrganizersSectionVisible(true);
          }

          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12 }
    );

    if (eventsSectionRef.current) {
      observer.observe(eventsSectionRef.current);
    }

    if (organizersSectionRef.current) {
      observer.observe(organizersSectionRef.current);
    }

    return () => observer.disconnect();
  }, []);

  /* =====================================================
     FETCH EVENTS
  ===================================================== */

  useEffect(() => {
    const controller = new AbortController();

    const fetchEvents = async () => {
      setEventsLoading(true);
      setEventsError("");
      setEvents([]);

      try {
        const responseData = await getAllEvents({
          signal: controller.signal,
        });
        const eventData = Array.isArray(responseData)
          ? responseData
          : Array.isArray(responseData?.data)
            ? responseData.data
            : Array.isArray(responseData?.events)
              ? responseData.events
              : null;

        if (!eventData) {
          throw new Error("The events service returned an invalid response.");
        }

        setEvents(getUpcomingEvents(eventData).slice(0, 4));
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }

        console.error("Failed to fetch upcoming events:", error);
        setEvents([]);
        setEventsError("Upcoming events could not be loaded.");
      } finally {
        if (!controller.signal.aborted) {
          setEventsLoading(false);
        }
      }
    };

    fetchEvents();

    return () => controller.abort();
  }, [eventsRefresh]);

  useEffect(() => {
    const refreshEvents = () => {
      setEventsRefresh((currentRefresh) => currentRefresh + 1);
    };
    const refreshVisiblePage = () => {
      if (document.visibilityState === "visible") {
        refreshEvents();
      }
    };

    window.addEventListener("focus", refreshEvents);
    window.addEventListener("events-updated", refreshEvents);
    document.addEventListener("visibilitychange", refreshVisiblePage);

    return () => {
      window.removeEventListener("focus", refreshEvents);
      window.removeEventListener("events-updated", refreshEvents);
      document.removeEventListener("visibilitychange", refreshVisiblePage);
    };
  }, []);

  useEffect(() => {
    const midnightTimeout = window.setTimeout(() => {
      setEvents((currentEvents) => getUpcomingEvents(currentEvents));
    }, getMillisecondsUntilNextKolkataMidnight());

    return () => window.clearTimeout(midnightTimeout);
  }, [events]);

  useEffect(() => {
    const controller = new AbortController();

    const fetchComments = async () => {
      setCommentsLoading(true);
      setCommentsError("");

      try {
        const response = await axios.get(
          "https://event-userbackend.vercel.app/comments/public",
          { signal: controller.signal }
        );
        const responseData = response.data;
        const commentData = Array.isArray(responseData)
          ? responseData
          : Array.isArray(responseData?.comments)
            ? responseData.comments
            : Array.isArray(responseData?.data)
              ? responseData.data
              : Array.isArray(responseData?.data?.comments)
                ? responseData.data.comments
                : null;

        if (!commentData) {
          throw new Error("The comments service returned an invalid response.");
        }

        setComments(commentData);
      } catch (error) {
        if (error.code === "ERR_CANCELED") {
          return;
        }

        console.error("Failed to fetch community comments:", error);
        setCommentsError(
          error.response?.data?.message ||
            "Community comments could not be loaded."
        );
      } finally {
        if (!controller.signal.aborted) {
          setCommentsLoading(false);
        }
      }
    };

    fetchComments();

    return () => controller.abort();
  }, [commentsRetry]);

  useEffect(() => {
    const refreshComments = () => {
      setCommentsRetry((attempt) => attempt + 1);
    };

    window.addEventListener("community-comment-created", refreshComments);
    return () =>
      window.removeEventListener("community-comment-created", refreshComments);
  }, []);

  const renderCommentCard = (comment, index) => {
    const name = comment.name || "Eventora community member";
    const profileImage =
      comment.profileImage || comment.avatarUrl || comment.image || "";
    const initials = name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0))
      .join("")
      .toUpperCase();
    const role =
      String(comment.role || "").toLowerCase() === "organizer"
        ? "Event Organizer"
        : "Event User";

    return (
      <article
        className="organizer-card"
        key={comment._id || comment.id || `${name}-${index}`}
        style={{ "--card-heart-delay": `${(index % 5) * 0.08}s` }}
      >
        <span className="organizer-card-hearts" aria-hidden="true">
          <span className="organizer-card-heart card-heart-one">♥</span>
          <span className="organizer-card-heart card-heart-two">♥</span>
          <span className="organizer-card-heart card-heart-three">♥</span>
        </span>
        <div className="quote-icon" aria-hidden="true">
          “
        </div>
        <p>{comment.comment || comment.text}</p>
        <div className="organizer-user">
          <div className="organizer-avatar">
            {initials || "E"}
            {profileImage && (
              <img
                src={profileImage}
                alt=""
                onError={(event) => {
                  event.currentTarget.style.display = "none";
                }}
              />
            )}
          </div>
          <div>
            <strong>{name}</strong>
            <span>{role}</span>
          </div>
        </div>
      </article>
    );
  };

  /* =====================================================
     IMAGE URL
  ===================================================== */

  const getImageUrl = (item) => {
    if (!item) return null;

    const image =
      item.image ||
      item.poster ||
      item.imageUrl ||
      item.eventImage ||
      item.photo;

    if (!image) {
      return null;
    }

    // Base64
    if (image.startsWith("data:image")) {
      return image;
    }

    // Complete URL
    if (
      image.startsWith("http://") ||
      image.startsWith("https://")
    ) {
      return image;
    }

    // Relative image path
    const baseURL =
      "https://api-admin-rouge.vercel.app";

    return `${baseURL}/${image.replace(/^\/+/, "")}`;
  };

  /* =====================================================
     EVENT DATE
  ===================================================== */

  const formatDate = (date) => {
    return formatEventDateInKolkata(date);
  };

  /* =====================================================
     EVENT ID
  ===================================================== */

  const openEvent = (event) => {
    const id = event._id || event.id;

    if (!id) return;

    navigate(`/eventdetails/${id}`);
  };

  return (
    <section className="home-highlights">

      {/* =================================================
          BACKGROUND SPARKLES
      ================================================= */}

      <div className="home-sparkle home-sparkle-1"></div>
      <div className="home-sparkle home-sparkle-2"></div>
      <div className="home-sparkle home-sparkle-3"></div>
      <div className="home-sparkle home-sparkle-4"></div>
      <div className="home-sparkle home-sparkle-5"></div>

      {/* =================================================
          EVENTS SECTION
      ================================================= */}

      <div
        ref={eventsSectionRef}
        className={`highlight-section events-highlight-section ${
          eventsSectionVisible ? "is-visible" : ""
        }`}
      >

        <div className="section-heading-row">

          <div>
            <span className="section-small-title">
              ✦ DON'T MISS OUT
            </span>

            <h2>
              Upcoming{" "}
              <span>Events</span>
            </h2>

            <p>
              Find something exciting and make
              your next experience unforgettable.
            </p>
          </div>

          <button
            className="view-all-btn"
            onClick={() => navigate("/events")}
          >
            View All
            <span>→</span>
          </button>

        </div>

        <div className="home-events-grid">

          {eventsLoading ? (
            <>
              {[1, 2, 3, 4].map((item) => (
                <div
                  className="event-home-skeleton"
                  key={item}
                ></div>
              ))}
            </>
          ) : eventsError ? (
            <div className="empty-highlight" role="alert">
              <p>{eventsError}</p>
              <button
                type="button"
                className="comments-retry-btn"
                onClick={() =>
                  setEventsRefresh((currentRefresh) => currentRefresh + 1)
                }
              >
                Try again
              </button>
            </div>
          ) : events.length > 0 ? (
            events.map((event, index) => {

              const imageUrl =
                getImageUrl(event);

              const eventName =
                event.name ||
                event.eventName ||
                event.title ||
                "Untitled Event";

              return (
                <div
                  className="home-event-card"
                  key={
                    event._id ||
                    event.id ||
                    index
                  }
                  style={{ "--event-enter-delay": `${index * 110}ms` }}
                  onClick={() =>
                    openEvent(event)
                  }
                >

                  <div className="home-event-image">

                    {imageUrl ? (
                      <img
                        src={imageUrl}
                        alt={eventName}
                      />
                    ) : (
                      <div className="event-home-placeholder">
                        ✨
                      </div>
                    )}

                    <span className="home-event-category">
                      {event.category ||
                        event.eventCategory ||
                        "Event"}
                    </span>

                    <TicketAvailability
                      event={event}
                      compact
                      overlay
                    />

                  </div>

                  <div className="home-event-content">

                    <h3>
                      {eventName}
                    </h3>

                    <div className="home-event-meta">

                      <span>
                        📅{" "}
                        {formatDate(
                          event.date
                        )}
                      </span>

                      <span>
                        📍{" "}
                        {event.location ||
                          event.venue ||
                          "Location unavailable"}
                      </span>

                    </div>

                    <div className="home-event-bottom">

                      <strong>
                        {formatEventPrice(event)}
                      </strong>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          openEvent(event);
                        }}
                      >
                        View Details →
                      </button>

                    </div>

                  </div>

                </div>
              );
            })
          ) : (
            <div className="empty-highlight">
              <span>🎟️</span>
              <p>
                No upcoming events available at the moment. Stay tuned for new
                events!
              </p>
            </div>
          )}

        </div>

      </div>

      <Memories title="Memory Story" />

      {/* =================================================
          HAPPY CUSTOMERS
      ================================================= */}

      <div
        ref={organizersSectionRef}
        className={`organizers-section ${
          organizersSectionVisible ? "is-visible hearts-active" : ""
        }`}
      >

        <div className="organizers-heading">

          <span className="section-small-title">
            ✦ OUR COMMUNITY
          </span>

          <div
            className={`organizers-title-wrap ${
              organizersSectionVisible ? "is-visible" : ""
            }`}
          >
            <h2>
              Happy{" "}
              <span>Customers</span>
            </h2>
            <span className="organizer-heart-burst" aria-hidden="true">
              <span className="organizer-heart heart-one">♥</span>
              <span className="organizer-heart heart-two">♥</span>
              <span className="organizer-heart heart-three">♥</span>
              <span className="organizer-heart heart-four">♥</span>
              <span className="organizer-heart heart-five">♥</span>
              <span className="organizer-heart heart-six">♥</span>
              <span className="organizer-heart heart-seven">♥</span>
              <span className="organizer-heart heart-eight">♥</span>
            </span>
          </div>

          <p>
            Hear from the users and organizers who make our community special.
          </p>

        </div>

        {commentsLoading ? (
          <div className="empty-highlight" role="status">
            <p>Loading community comments...</p>
          </div>
        ) : commentsError ? (
          <div className="empty-highlight" role="alert">
            <p>{commentsError}</p>
            <button
              type="button"
              className="comments-retry-btn"
              onClick={() => setCommentsRetry((attempt) => attempt + 1)}
            >
              Try again
            </button>
          </div>
        ) : comments.length === 0 ? (
          <div className="empty-highlight">
            <p>Be the first to share a comment with the community.</p>
          </div>
        ) : comments.length >= 3 ? (
          <div
            className="organizer-carousel-viewport"
            style={{ "--review-duration": `${comments.length * 7}s` }}
            role="region"
            aria-roledescription="carousel"
            aria-label="Community comments"
            tabIndex={0}
          >
            <div className="organizer-cards-track">
              <div className="organizer-cards-group">
                {comments.map(renderCommentCard)}
              </div>
              <div className="organizer-cards-group" aria-hidden="true">
                {comments.map(renderCommentCard)}
              </div>
            </div>
          </div>
        ) : (
          <div className="organizer-cards organizer-cards-static">
            {comments.map(renderCommentCard)}
          </div>
        )}

      </div>

    </section>
  );
}

export default HomeHighlights;