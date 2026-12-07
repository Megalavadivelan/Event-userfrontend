import { useEffect, useRef, useState } from "react";

import {
  useLocation,
  useNavigate,
} from "react-router-dom";

import axios from "axios";
import SuccessCelebration from "./SuccessCelebration.jsx";
import TicketAvailability from "./TicketAvailability.jsx";
import { getEventById, USER_API_BASE_URL } from "../services/eventApi.js";
import {
  formatEventPrice,
  getEventPrice,
} from "../utils/eventPrice.js";

import "../styles/BookTickets.css";

const BOOKING_API = `${USER_API_BASE_URL}/booking/create`;

const BookTickets = () => {
  const navigate =
    useNavigate();

  const location =
    useLocation();

  const initialEvent =
    location.state?.event;

  const [eventData, setEventData] =
    useState(initialEvent);

  const event = eventData || initialEvent;

  const [ticketCount, setTicketCount] =
    useState(1);

  const [attendees, setAttendees] =
    useState([
      {
        name: "",
        email: "",
        phone: "",
      },
    ]);

  const [submitting, setSubmitting] =
    useState(false);

  const [showBookingSuccess, setShowBookingSuccess] =
    useState(false);

  const [showBookingConfirmation, setShowBookingConfirmation] =
    useState(false);

  const [availabilityLoading, setAvailabilityLoading] =
    useState(Boolean(initialEvent));

  const [availabilityError, setAvailabilityError] =
    useState("");

  const [bookingError, setBookingError] =
    useState("");

  const bookingAttemptRef = useRef(null);
  const bookingSubmissionRef = useRef(false);

  const eventId =
    event?._id || event?.id;

  const getBookingAttemptKey = async (userId, bookingData) => {
    const storageKey = `eventora:booking:${userId}:${eventId}`;
    const normalizedPayload = JSON.stringify({
      eventId: String(bookingData.eventId),
      numberOfTickets: Number(bookingData.numberOfTickets),
      attendees: bookingData.attendees.map((attendee) => ({
        name: attendee.name.trim(),
        email: attendee.email.trim().toLowerCase(),
        phone: attendee.phone.trim(),
      })),
    });
    const digest = await window.crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(normalizedPayload)
    );
    const payloadHash = Array.from(new Uint8Array(digest))
      .map((byte) => byte.toString(16).padStart(2, "0"))
      .join("");

    if (
      bookingAttemptRef.current?.storageKey === storageKey &&
      bookingAttemptRef.current.payloadHash === payloadHash
    ) {
      return bookingAttemptRef.current.key;
    }

    let existingAttempt;
    try {
      existingAttempt = JSON.parse(
        window.sessionStorage.getItem(storageKey) || "null"
      );
    } catch (error) {
      console.warn("Could not read the pending booking attempt:", error);
    }

    if (existingAttempt?.payloadHash === payloadHash) {
      bookingAttemptRef.current = {
        storageKey,
        key: existingAttempt.key,
        payloadHash,
      };
      return existingAttempt.key;
    }

    const key = window.crypto.randomUUID();
    const attempt = { key, payloadHash };
    bookingAttemptRef.current = { storageKey, ...attempt };
    try {
      window.sessionStorage.setItem(storageKey, JSON.stringify(attempt));
    } catch (error) {
      console.warn("Could not persist the pending booking attempt:", error);
    }
    return key;
  };

  const clearBookingAttempt = (userId) => {
    const storageKey = `eventora:booking:${userId}:${eventId}`;
    if (bookingAttemptRef.current?.storageKey === storageKey) {
      bookingAttemptRef.current = null;
    }
    try {
      window.sessionStorage.removeItem(storageKey);
    } catch (error) {
      console.warn("Could not clear the completed booking attempt:", error);
    }
  };

  useEffect(() => {
    if (!eventId) {
      return undefined;
    }

    const controller = new AbortController();
    const loadAvailability = async () => {
      setAvailabilityLoading(true);
      setAvailabilityError("");

      try {
        const freshEvent = await getEventById(eventId, {
          signal: controller.signal,
        });
        setEventData(freshEvent);
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }
        console.error("Failed to refresh ticket availability:", error);
        setAvailabilityError(
          "Ticket availability could not be refreshed. Please try again."
        );
      } finally {
        if (!controller.signal.aborted) {
          setAvailabilityLoading(false);
        }
      }
    };

    loadAvailability();
    return () => controller.abort();
  }, [eventId]);

  // =====================================================
  // EVENT NOT FOUND
  // =====================================================

  if (!event) {
    return (
      <div className="booking-error-page">
        <div className="booking-error-card">

          <h2>
            Event not found
          </h2>

          <p>
            Please select an event
            before booking.
          </p>

          <button
            onClick={() =>
              navigate("/events")
            }
          >
            Back to Events
          </button>

        </div>
      </div>
    );
  }

  // =====================================================
  // EVENT DATA
  // =====================================================

  const eventName =
    event.name ||
    event.eventName ||
    event.title ||
    "Untitled Event";

  const ticketPrice = getEventPrice(event);
  const priceConfigured = ticketPrice !== null;

  const availableTickets =
    event.remainingTickets !== undefined &&
    event.remainingTickets !== null &&
    event.remainingTickets !== "" &&
    Number.isInteger(Number(event.remainingTickets))
      ? Number(event.remainingTickets)
      : null;
  const maxSelectableTickets =
    availableTickets === null
      ? 0
      : Math.min(4, availableTickets);
  const isSoldOut =
    !availabilityLoading &&
    !availabilityError &&
    availableTickets === 0;

  const refreshEventAvailability = async () => {
    if (!eventId) {
      throw new Error("Event ID is unavailable.");
    }

    const freshEvent = await getEventById(eventId);
    setEventData(freshEvent);
    setAvailabilityError("");

    const refreshedRemaining = Number(freshEvent.remainingTickets);
    const nextTicketCount =
      Number.isInteger(refreshedRemaining) && refreshedRemaining > 0
        ? Math.min(ticketCount, 4, refreshedRemaining)
        : ticketCount;

    if (nextTicketCount !== ticketCount) {
      setTicketCount(nextTicketCount);
      setAttendees((previous) => {
        const updated = previous.slice(0, nextTicketCount);
        while (updated.length < nextTicketCount) {
          updated.push({ name: "", email: "", phone: "" });
        }
        return updated;
      });
    }

    window.dispatchEvent(new Event("events-updated"));
    return freshEvent;
  };

  // =====================================================
  // DATE
  // =====================================================

  const formatDate = (date) => {
    if (!date) {
      return "Date unavailable";
    }

    try {
      return new Date(
        date
      ).toLocaleDateString(
        "en-IN",
        {
          day: "2-digit",
          month: "short",
          year: "numeric",
        }
      );
    } catch {
      return "Date unavailable";
    }
  };

  // =====================================================
  // CHANGE TICKET COUNT
  // =====================================================

  const handleTicketChange = (
    count
  ) => {
    if (
      count < 1 ||
      count > maxSelectableTickets ||
      availabilityLoading ||
      availabilityError ||
      submitting
    ) {
      return;
    }

    setTicketCount(count);
    setBookingError("");

    setAttendees((previous) => {
      const updated = [
        ...previous,
      ];

      while (
        updated.length < count
      ) {
        updated.push({
          name: "",
          email: "",
          phone: "",
        });
      }

      return updated.slice(
        0,
        count
      );
    });
  };

  const handleAvailabilityRetry = async () => {
    setAvailabilityLoading(true);
    setAvailabilityError("");

    try {
      await refreshEventAvailability();
    } catch (error) {
      console.error("Failed to refresh ticket availability:", error);
      setAvailabilityError(
        "Ticket availability could not be refreshed. Please try again."
      );
    } finally {
      setAvailabilityLoading(false);
    }
  };

  // =====================================================
  // ATTENDEE CHANGE
  // =====================================================

  const handleAttendeeChange = (
    index,
    field,
    value
  ) => {
    setAttendees(
      (previous) => {
        const updated = [
          ...previous,
        ];

        updated[index] = {
          ...updated[index],
          [field]: value,
        };

        return updated;
      }
    );
  };

  // =====================================================
  // VALIDATION
  // =====================================================

  const validateBooking = () => {
    for (
      let i = 0;
      i < attendees.length;
      i++
    ) {
      const attendee =
        attendees[i];

      if (
        !attendee.name.trim() ||
        !attendee.email.trim() ||
        !attendee.phone.trim()
      ) {
        alert(
          `Please fill all details for Attendee ${
            i + 1
          }.`
        );

        return false;
      }

      const emailPattern =
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      if (
        !emailPattern.test(
          attendee.email
        )
      ) {
        alert(
          `Please enter a valid email for Attendee ${
            i + 1
          }.`
        );

        return false;
      }

      const phonePattern =
        /^[6-9]\d{9}$/;

      if (
        !phonePattern.test(
          attendee.phone
        )
      ) {
        alert(
          `Please enter a valid 10-digit phone number for Attendee ${
            i + 1
          }.`
        );

        return false;
      }
    }

    return true;
  };

  // =====================================================
  // CONFIRM BOOKING
  // =====================================================

  const handleRequestBookingConfirmation = () => {
    if (
      submitting ||
      bookingSubmissionRef.current ||
      availabilityLoading ||
      availabilityError ||
      !priceConfigured ||
      availableTickets === null ||
      availableTickets < 1 ||
      ticketCount > availableTickets
    ) {
      return;
    }

    if (!validateBooking()) {
      return;
    }

    setBookingError("");
    setShowBookingConfirmation(true);
  };

  const handleConfirmBooking =
    async () => {
      if (
        submitting ||
        bookingSubmissionRef.current ||
        availabilityLoading ||
        availabilityError ||
        !priceConfigured ||
        availableTickets === null ||
        availableTickets < 1 ||
        ticketCount > availableTickets
      ) {
        return;
      }

      if (!validateBooking()) {
        return;
      }

      bookingSubmissionRef.current = true;
      try {
        setSubmitting(true);
        setShowBookingSuccess(false);
        setBookingError("");

        // ===============================================
        // GET LOGGED-IN USER
        // ===============================================

        const storedUser =
          localStorage.getItem(
            "user"
          );

        if (!storedUser) {
          alert(
            "Please login before booking a ticket."
          );

          setShowBookingConfirmation(false);
          navigate("/login", {
            replace: true,
          });
          return;
        }

        const token =
          localStorage.getItem("token");

        if (!token) {
          alert(
            "Your session has expired. Please log in again."
          );

          setShowBookingConfirmation(false);
          navigate("/login", {
            replace: true,
          });
          return;
        }

        const user =
          JSON.parse(
            storedUser
          );

        // ===============================================
        // USER ID
        // ===============================================

        const userId =
          user.id ||
          user._id ||
          user.userId;

        const userName =
          user.name ||
          user.userName ||
          "";

        const userEmail =
          user.email ||
          user.userEmail ||
          "";

        if (
          !userId ||
          !userName ||
          !userEmail
        ) {
          alert(
            "User information is missing. Please login again."
          );

          localStorage.removeItem(
            "user"
          );

          localStorage.removeItem(
            "token"
          );

          localStorage.removeItem(
            "authToken"
          );

          setShowBookingConfirmation(false);
          navigate("/");
          return;
        }

        // ===============================================
        // EVENT ID
        // ===============================================

        if (!eventId) {
          alert(
            "Event ID is missing."
          );

          setShowBookingConfirmation(false);
          navigate("/events");
          return;
        }

        // ===============================================
        // TOTAL
        // ===============================================

        const totalAmount = ticketPrice * ticketCount;

        // ===============================================
        // BOOKING DATA
        // ===============================================

        const bookingData = {
          userId,

          userName,

          userEmail,

          eventId,

          eventName,

          eventDate:
            event.date || null,

          eventTime:
            event.time || "",

          eventLocation:
            event.location ||
            event.venue ||
            "",

          eventCategory:
            event.category ||
            event.eventCategory ||
            "Event",

          ticketPrice,

          numberOfTickets:
            ticketCount,

          attendees,

          totalAmount,
        };

        const idempotencyKey = await getBookingAttemptKey(
          userId,
          bookingData
        );

        // ===============================================
        // CREATE BOOKING
        // ===============================================

        const response =
          await axios.post(
            BOOKING_API,
            bookingData,
            {
              headers: {
                Authorization: `Bearer ${token}`,
                "Idempotency-Key": idempotencyKey,
              },
            }
          );

        if (
          response.data?.success
        ) {
          clearBookingAttempt(userId);
          window.dispatchEvent(new Event("events-updated"));
          try {
            await refreshEventAvailability();
          } catch (refreshError) {
            console.error(
              "Booking succeeded but ticket availability could not refresh:",
              refreshError
            );
            setAvailabilityError(
              "Booking confirmed, but ticket availability could not be refreshed."
            );
          }
          setShowBookingSuccess(true);
          setShowBookingConfirmation(false);
        } else {
          setShowBookingConfirmation(false);
          setBookingError(
            response.data
              ?.message ||
              "Booking failed."
          );
        }
      } catch (error) {
        setShowBookingConfirmation(false);
        const errorMessage =
          error.response?.data?.message ||
          error.message;

        console.error("BOOKING ERROR:", errorMessage);

        if (error.response && error.response.status < 500) {
          const storedUser = localStorage.getItem("user");
          if (storedUser) {
            try {
              const parsedUser = JSON.parse(storedUser);
              clearBookingAttempt(
                parsedUser.id || parsedUser._id || parsedUser.userId
              );
            } catch (parseError) {
              console.error("Could not clear rejected booking attempt:", parseError);
            }
          }
        }

        if (
          error.response?.data?.code === "INSUFFICIENT_CAPACITY" ||
          error.response?.status === 409
        ) {
          setBookingError(
            "Seats are not available. Please try again later."
          );
          window.dispatchEvent(new Event("events-updated"));
          try {
            await refreshEventAvailability();
          } catch (refreshError) {
            console.error(
              "Failed to refresh availability after capacity conflict:",
              refreshError
            );
            setAvailabilityError(
              "Availability could not be refreshed. Please try again."
            );
          }
          return;
        }

        if (error.response?.status === 401) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");

          alert(
            "Your session has expired. Please log in again."
          );

          navigate("/login", {
            replace: true,
          });
          return;
        }

        setBookingError(
          error.response?.data?.message ||
            "Unable to book ticket. Please try again."
        );
      } finally {
        bookingSubmissionRef.current = false;
        setSubmitting(false);
      }
    };

  // =====================================================
  // PAGE
  // =====================================================

  return (
    <>
    <section className="booking-page">

      <div className="booking-sparkle booking-sparkle-1">
        ✦
      </div>

      <div className="booking-sparkle booking-sparkle-2">
        ✦
      </div>

      <div className="booking-sparkle booking-sparkle-3">
        ✦
      </div>

      <div className="booking-header">

        <button
          className="booking-back-btn"
          onClick={() =>
            navigate(-1)
          }
        >
          ← Back
        </button>

        <div>
          <span className="booking-small-title">
            ✦ EVENTORA
          </span>

          <h1>
            Book Your{" "}
            <span>
              Tickets
            </span>
          </h1>

          <p>
            Reserve your seats
            and share attendee
            details.
          </p>
        </div>

      </div>

      <div className="booking-container">

        {/* EVENT SUMMARY */}

        <div className="booking-event-card">

          <div className="booking-event-info">

            <span className="booking-event-category">
              {event.category ||
                event.eventCategory ||
                "EVENT"}
            </span>

            <h2>
              {eventName}
            </h2>

            <div className="booking-event-details">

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

              {event.time && (
                <span>
                  🕐{" "}
                  {event.time}
                </span>
              )}

            </div>

            <div className="booking-price">

              <span>
                Ticket Price
              </span>

              <strong>
                {formatEventPrice(event)}
              </strong>

            </div>

            <TicketAvailability event={event} />

            {availabilityLoading && (
              <p className="availability-feedback" role="status">
                Refreshing ticket availability...
              </p>
            )}

            {availabilityError && (
              <div className="availability-error" role="alert">
                <span>{availabilityError}</span>
                <button
                  type="button"
                  onClick={handleAvailabilityRetry}
                  disabled={availabilityLoading || submitting}
                >
                  Try again
                </button>
              </div>
            )}

            {isSoldOut && (
              <div className="sold-out-notice" role="status">
                <strong>Seats are not available!</strong>
                <span>
                  All tickets for this event have been booked. Please try
                  another event.
                </span>
              </div>
            )}

          </div>

        </div>

        {/* TICKET COUNT */}

        <div className="booking-section">

          <div className="booking-section-title">

            <span className="step-number">
              01
            </span>

            <div>
              <h2>
                Number of Tickets
              </h2>

              <p>
                {maxSelectableTickets > 0
                  ? `You can select up to ${maxSelectableTickets} ${
                      maxSelectableTickets === 1 ? "ticket" : "tickets"
                    }.`
                  : "No tickets are currently available."}
              </p>
            </div>

          </div>

          <div className="ticket-counter">

            <button
              onClick={() =>
                handleTicketChange(
                  ticketCount - 1
                )
              }
              disabled={
                ticketCount === 1 ||
                availabilityLoading ||
                Boolean(availabilityError) ||
                submitting
              }
            >
              −
            </button>

            <div className="ticket-count">

              <strong>
                {ticketCount}
              </strong>

              <span>
                {ticketCount === 1
                  ? "Ticket"
                  : "Tickets"}
              </span>

            </div>

            <button
              onClick={() =>
                handleTicketChange(
                  ticketCount + 1
                )
              }
              disabled={
                ticketCount >= maxSelectableTickets ||
                availabilityLoading ||
                Boolean(availabilityError) ||
                submitting
              }
            >
              +
            </button>

          </div>

          <div className="ticket-limit">
            {availabilityLoading
              ? "Checking available tickets..."
              : availableTickets === null
                ? "Ticket availability is unavailable."
                : `${availableTickets} ${
                    availableTickets === 1 ? "ticket" : "tickets"
                  } remaining`}
          </div>

        </div>

        {/* ATTENDEE DETAILS */}

        <div className="booking-section">

          <div className="booking-section-title">

            <span className="step-number">
              02
            </span>

            <div>
              <h2>
                Attendee Details
              </h2>

              <p>
                Enter details for
                each ticket holder.
              </p>
            </div>

            <span className="attendee-count">
              {ticketCount}{" "}
              {ticketCount === 1
                ? "Attendee"
                : "Attendees"}
            </span>

          </div>

          <div className="attendees-container">

            {attendees.map(
              (
                attendee,
                index
              ) => (
                <div
                  className="attendee-card"
                  key={index}
                >

                  <div className="attendee-header">

                    <div className="attendee-number">
                      {index + 1}
                    </div>

                    <div>
                      <h3>
                        Attendee{" "}
                        {index + 1}
                      </h3>

                      <span>
                        Ticket{" "}
                        {index + 1}
                      </span>
                    </div>

                  </div>

                  <div className="attendee-form">

                    <div className="form-group">

                      <label>
                        Full Name
                      </label>

                      <input
                        type="text"
                        placeholder="Enter attendee name"
                        value={
                          attendee.name
                        }
                        onChange={(e) =>
                          handleAttendeeChange(
                            index,
                            "name",
                            e.target.value
                          )
                        }
                      />

                    </div>

                    <div className="form-group">

                      <label>
                        Email Address
                      </label>

                      <input
                        type="email"
                        placeholder="Enter email address"
                        value={
                          attendee.email
                        }
                        onChange={(e) =>
                          handleAttendeeChange(
                            index,
                            "email",
                            e.target.value
                          )
                        }
                      />

                    </div>

                    <div className="form-group">

                      <label>
                        Phone Number
                      </label>

                      <input
                        type="tel"
                        maxLength="10"
                        placeholder="10-digit phone number"
                        value={
                          attendee.phone
                        }
                        onChange={(e) =>
                          handleAttendeeChange(
                            index,
                            "phone",
                            e.target.value.replace(
                              /\D/g,
                              ""
                            )
                          )
                        }
                      />

                    </div>

                  </div>

                </div>
              )
            )}

          </div>

        </div>

        {/* SUMMARY */}

        <div className="booking-summary">

          <div className="summary-left">

            <span>
              Selected Tickets
            </span>

            <strong>
              {ticketCount}
            </strong>

          </div>

          <div className="summary-middle">

            <span>
              Total Amount
            </span>

            <strong>
              {!priceConfigured
                ? "Price Unavailable"
                : ticketPrice === 0
                  ? "Free"
                  : `₹${(ticketPrice * ticketCount).toLocaleString("en-IN")}`}
            </strong>

          </div>

          {bookingError && (
            <p className="booking-error-message" role="alert">
              {bookingError}
            </p>
          )}

          <button
            className="confirm-booking-btn"
            onClick={
              handleRequestBookingConfirmation
            }
            disabled={
              submitting ||
              availabilityLoading ||
              Boolean(availabilityError) ||
              !priceConfigured ||
              availableTickets === null ||
              availableTickets === 0 ||
              ticketCount > availableTickets
            }
          >
            {submitting
              ? "Booking..."
              : isSoldOut
                ? "Sold Out"
                : "Confirm Booking"}

            {!submitting && !isSoldOut && (
              <span>
                →
              </span>
            )}
          </button>

        </div>

      </div>
    </section>
    {showBookingSuccess && (
      <SuccessCelebration
        label="BOOKING CONFIRMED"
        title="Booking confirmed successfully!"
        description={`Your booking for ${eventName} has been confirmed.`}
        actionLabel="View My Bookings"
        onAction={() => navigate("/mybookings")}
      />
    )}
    {showBookingConfirmation && (
      <div
        className="booking-confirmation-backdrop"
        role="presentation"
      >
        <div
          className="booking-confirmation-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="booking-confirmation-title"
          aria-describedby="booking-confirmation-message booking-confirmation-note"
        >
          <span className="booking-confirmation-eyebrow">
            EVENTORA
          </span>
          <h2 id="booking-confirmation-title">
            Confirm Your Booking?
          </h2>
          <p id="booking-confirmation-message">
            Are you sure you want to confirm this booking?
          </p>
          <p
            className="booking-confirmation-note"
            id="booking-confirmation-note"
          >
            Cancellation is not available once your booking is confirmed.
          </p>
          <div className="booking-confirmation-actions">
            <button
              type="button"
              className="booking-confirmation-cancel"
              onClick={() => setShowBookingConfirmation(false)}
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="button"
              className="booking-confirmation-submit"
              onClick={handleConfirmBooking}
              disabled={submitting}
            >
              {submitting ? "Booking..." : "Confirm"}
            </button>
          </div>
        </div>
      </div>
    )}
    </>
  );
};

export default BookTickets;