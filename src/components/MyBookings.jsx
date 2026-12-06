import { useCallback, useEffect, useRef, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { USER_API_BASE_URL } from "../services/eventApi.js";
import "../styles/MyBookings.css";

const getKolkataDateKey = (value) => {
  const date = value === undefined ? new Date() : new Date(value);
  if (!Number.isFinite(date.getTime())) {
    return null;
  }

  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const values = Object.fromEntries(
    parts
      .filter((part) => part.type !== "literal")
      .map(({ type, value: partValue }) => [type, partValue])
  );

  return `${values.year}-${values.month}-${values.day}`;
};

const getRemainingCancellationDays = (eventDate) => {
  if (
    eventDate === undefined ||
    eventDate === null ||
    eventDate === ""
  ) {
    return null;
  }

  const eventDateKey = getKolkataDateKey(eventDate);
  const todayKey = getKolkataDateKey();

  if (!eventDateKey || !todayKey) {
    return null;
  }

  const deadline = new Date(`${eventDateKey}T00:00:00.000Z`);
  deadline.setUTCDate(deadline.getUTCDate() - 5);

  return Math.max(
    0,
    Math.round(
      (deadline.getTime() -
        Date.parse(`${todayKey}T00:00:00.000Z`)) /
        86400000
    )
  );
};

const isBookingCancelled = (booking) =>
  String(booking?.status || "").trim().toLowerCase() === "cancelled";

const getRefundStatusMessage = (status) => {
  if (status === "Mock Refunded") {
    return "Mock Refunded — no real payment was processed.";
  }
  if (status === "Not Applicable") {
    return "Refund not applicable.";
  }
  if (status === "Refunded" || status === "Completed") {
    return "Refund Successfully Completed";
  }
  return `Refund status: ${status || "Not available"}`;
};

const MyBookings = () => {
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [showCancelConfirmation, setShowCancelConfirmation] = useState(false);
  const [cancellationPending, setCancellationPending] = useState(false);
  const [cancellationError, setCancellationError] = useState("");
  const cancellationRequestRef = useRef(false);

  const fetchBookings = useCallback(async () => {
    const storedUser = localStorage.getItem("user");
    const token = localStorage.getItem("token");

    if (!storedUser || !token) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      navigate("/login", { replace: true });
      return;
    }

    let user;

    try {
      user = JSON.parse(storedUser);
    } catch {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      navigate("/login", { replace: true });
      return;
    }

    const userId = user._id || user.id || user.userId;

    if (!userId) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      navigate("/login", { replace: true });
      return;
    }

    try {
      const response = await axios.get(
        `${USER_API_BASE_URL}/booking/user/${encodeURIComponent(userId)}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.data?.success) {
        const userBookings = response.data.bookings;

        if (!Array.isArray(userBookings)) {
          setBookings([]);
          setLoadError("The bookings response was not in the expected format.");
          return;
        }

        setBookings(userBookings);
      } else {
        setBookings([]);
        setLoadError(
          response.data?.message || "Unable to load your bookings."
        );
      }
    } catch (error) {
      setBookings([]);
      const errorMessage =
        error.response?.data?.message ||
        "Failed to load your bookings. Please try again.";

      console.error("Failed to fetch bookings:", errorMessage);

      if (error.response?.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/login", { replace: true });
        return;
      }

      setLoadError(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    // Booking state is updated only after the async request settles.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchBookings();
  }, [fetchBookings]);

  const formatDate = (date) => {
    if (!date) return "N/A";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatTime = (date) => {
    if (!date) return "N/A";

    return new Date(date).toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const closePopup = () => {
    if (cancellationRequestRef.current) {
      return;
    }

    setSelectedBooking(null);
    setShowCancelConfirmation(false);
    setCancellationError("");
  };

  const remainingCancellationDays = selectedBooking
    ? getRemainingCancellationDays(selectedBooking.eventDate)
    : null;

  const confirmCancellation = async () => {
    if (cancellationRequestRef.current) {
      return;
    }

    if (!selectedBooking?._id) {
      setCancellationError("The booking ID is unavailable.");
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) {
      localStorage.removeItem("user");
      navigate("/login", { replace: true });
      return;
    }

    cancellationRequestRef.current = true;
    setCancellationPending(true);
    setCancellationError("");

    try {
      const response = await axios.patch(
        `${USER_API_BASE_URL}/booking/cancel/${encodeURIComponent(
          selectedBooking._id
        )}`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      const cancelledBooking = response.data?.booking;

      if (
        response.data?.success !== true ||
        !cancelledBooking ||
        !isBookingCancelled(cancelledBooking)
      ) {
        throw new Error(
          response.data?.message ||
            "The backend did not confirm that this booking was cancelled."
        );
      }

      const updatedBooking = {
        ...selectedBooking,
        ...cancelledBooking,
      };
      setSelectedBooking(updatedBooking);
      setBookings((currentBookings) =>
        currentBookings.map((booking) =>
          String(booking._id) === String(updatedBooking._id)
            ? { ...booking, ...updatedBooking }
            : booking
        )
      );
      setShowCancelConfirmation(false);
    } catch (error) {
      if (error.response?.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/login", { replace: true });
        return;
      }

      const message =
        error.response?.data?.message ||
        error.message ||
        "Unable to cancel this booking. Please try again.";
      console.error("Failed to cancel booking:", message);
      setCancellationError(message);
    } finally {
      cancellationRequestRef.current = false;
      setCancellationPending(false);
    }
  };

  if (loading) {
    return (
      <div className="my-bookings-page">
        <div className="bookings-loading">
          <div className="loading-spinner"></div>
          <p>Loading your bookings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="my-bookings-page">

      {/* BACKGROUND GLOW */}
      <div className="booking-glow glow-one"></div>
      <div className="booking-glow glow-two"></div>

      <div className="my-bookings-container">

        {/* HEADER */}
        <div className="my-bookings-header">
          <span className="header-line"></span>

          <div>
            <p className="booking-small-title">
              EVENTORA
            </p>

            <h1>My Bookings</h1>

            <p className="booking-subtitle">
              Your event tickets, all in one place
            </p>
          </div>

          <span className="header-line"></span>
        </div>

        {/* EMPTY STATE */}
        {loadError ? (
          <div className="empty-bookings bookings-load-error" role="alert">
            <h2>Unable to Load Bookings</h2>
            <p>{loadError}</p>
            <button
              type="button"
              className="view-booking-btn"
              onClick={() => {
                setLoading(true);
                setLoadError("");
                fetchBookings();
              }}
            >
              Try Again
            </button>
          </div>
        ) : bookings.length === 0 ? (
          <div className="empty-bookings">
            <div className="empty-icon">🎟️</div>

            <h2>No Bookings Yet</h2>

            <p>
              You haven't booked any events yet.
            </p>
          </div>
        ) : (
          <div className="booking-list">

            {bookings.map((booking, index) => (
              <div
                className="booking-row-card"
                key={booking._id || index}
                style={{
                  animationDelay: `${index * 0.08}s`,
                }}
              >

                {/* EVENT NAME */}
                <div className="booking-event-section">
                  <span className="booking-icon">🎫</span>

                  <div>
                    <span className="booking-label">
                      EVENT
                    </span>

                    <h3>
                      {booking.eventName || "Event"}
                    </h3>
                  </div>
                </div>

                {/* DATE */}
                <div className="booking-info">
                  <span className="booking-label">
                    DATE
                  </span>

                  <strong>
                    {formatDate(booking.eventDate)}
                  </strong>
                </div>

                {/* TIME */}
                <div className="booking-info">
                  <span className="booking-label">
                    TIME
                  </span>

                  <strong>
                    {booking.eventTime ||
                      (booking.eventDate
                        ? formatTime(booking.eventDate)
                        : "N/A")}
                  </strong>
                </div>

                {/* TICKETS */}
                <div className="booking-info tickets-info">
                  <span className="booking-label">
                    TICKETS
                  </span>

                  <strong>
                    {booking.numberOfTickets || 0}
                  </strong>
                </div>

                {/* VIEW BUTTON */}
                <button
                  className="view-booking-btn"
                  onClick={() =>
                    setSelectedBooking(booking)
                  }
                >
                  <span>View</span>
                  <span className="arrow">→</span>
                </button>

              </div>
            ))}
          </div>
        )}
      </div>

      {/* ================= POPUP ================= */}

      {selectedBooking && (
        <div
          className="booking-modal-overlay"
          onClick={closePopup}
        >

          <div
            className="booking-modal"
            onClick={(e) => e.stopPropagation()}
          >

            {/* TOP GLOW */}
            <div className="modal-top-glow"></div>

            {/* CLOSE */}
            <button
              className="modal-close-btn"
              onClick={closePopup}
            >
              ×
            </button>

            {/* MODAL HEADER */}
            <div className="modal-header">

              <div className="modal-ticket-icon">
                🎟️
              </div>

              <div>
                <span>BOOKING DETAILS</span>

                <h2>
                  {selectedBooking.eventName ||
                    "Event"}
                </h2>
              </div>

            </div>

            {/* EVENT DETAILS */}
            <div className="details-section">

              <h3 className="section-title">
                Event Information
              </h3>

              <div className="details-grid">

                <div className="detail-box">
                  <span>📅 Event Date</span>

                  <strong>
                    {formatDate(
                      selectedBooking.eventDate
                    )}
                  </strong>
                </div>

                <div className="detail-box">
                  <span>🕐 Event Time</span>

                  <strong>
                    {selectedBooking.eventTime ||
                      (selectedBooking.eventDate
                        ? formatTime(
                            selectedBooking.eventDate
                          )
                        : "N/A")}
                  </strong>
                </div>

                <div className="detail-box">
                  <span>🎟️ Tickets</span>

                  <strong>
                    {selectedBooking.numberOfTickets ||
                      0}
                  </strong>
                </div>

                <div className="detail-box">
                  <span>💰 Ticket Price</span>

                  <strong>
                    ₹
                    {selectedBooking.ticketPrice ||
                      0}
                  </strong>
                </div>

                <div className="detail-box total-box">
                  <span>💵 Total Amount</span>

                  <strong>
                    ₹
                    {selectedBooking.totalAmount ||
                      0}
                  </strong>
                </div>

              </div>
            </div>

            {/* USER DETAILS */}
            <div className="details-section">

              <h3 className="section-title">
                Booking User
              </h3>

              <div className="user-detail-box">

                <div>
                  <span>Name</span>
                  <strong>
                    {selectedBooking.userName ||
                      "N/A"}
                  </strong>
                </div>

                <div>
                  <span>Email</span>
                  <strong>
                    {selectedBooking.userEmail ||
                      "N/A"}
                  </strong>
                </div>

              </div>
            </div>

            {/* ATTENDEES */}
            <div className="details-section">

              <h3 className="section-title">
                Attendee Details
              </h3>

              <div className="attendees-list">

                {selectedBooking.attendees?.length >
                0 ? (
                  selectedBooking.attendees.map(
                    (attendee, index) => (
                      <div
                        className="attendee-card"
                        key={index}
                        style={{
                          animationDelay: `${
                            index * 0.08
                          }s`,
                        }}
                      >

                        <div className="attendee-number">
                          {index + 1}
                        </div>

                        <div className="attendee-info">

                          <strong>
                            {attendee.name}
                          </strong>

                          <span>
                            {attendee.email}
                          </span>

                          <span>
                            📞 {attendee.phone}
                          </span>

                        </div>

                      </div>
                    )
                  )
                ) : (
                  <p className="no-attendees">
                    No attendee details available
                  </p>
                )}

              </div>
            </div>

            {/* BOOKED DATE + TIME */}
            <div className="details-section">

              <h3 className="section-title">
                Booking Information
              </h3>

              <div className="booking-created">

                <div className="created-item">

                  <div className="created-icon">
                    📆
                  </div>

                  <div>
                    <span>Booked Date</span>

                    <strong>
                      {formatDate(
                        selectedBooking.createdAt
                      )}
                    </strong>
                  </div>

                </div>

                <div className="created-item">

                  <div className="created-icon">
                    🕐
                  </div>

                  <div>
                    <span>Booked Time</span>

                    <strong>
                      {formatTime(
                        selectedBooking.createdAt
                      )}
                    </strong>
                  </div>

                </div>

              </div>
            </div>

            <div className="booking-cancellation-actions">
              {isBookingCancelled(selectedBooking) ? (
                <div
                  className="booking-cancellation-status"
                  role="status"
                  aria-live="polite"
                >
                  <strong>Booking Cancelled</strong>
                  <span>
                    {getRefundStatusMessage(
                      selectedBooking.refundStatus
                    )}
                  </span>
                </div>
              ) : (
                <>
                  {cancellationError && (
                    <p className="booking-cancellation-error" role="alert">
                      {cancellationError}
                    </p>
                  )}
                  <button
                    type="button"
                    className="cancel-booking-btn"
                    onClick={() => {
                      setCancellationError("");
                      setShowCancelConfirmation(true);
                    }}
                  >
                    Cancel Booking
                  </button>
                </>
              )}
            </div>

            {/* FOOTER */}
            <div className="modal-footer">
              <span>Eventora</span>

              <span>
                Booking ID:{" "}
                {selectedBooking._id
                  ? selectedBooking._id.slice(-8)
                  : "N/A"}
              </span>
            </div>

          </div>
        </div>
      )}

      {selectedBooking && showCancelConfirmation && (
        <div
          className="cancel-confirmation-overlay"
          onClick={() => {
            if (!cancellationRequestRef.current) {
              setShowCancelConfirmation(false);
              setCancellationError("");
            }
          }}
        >
          <section
            className="cancel-confirmation-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cancel-confirmation-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="cancel-confirmation-icon">!</div>
            <p className="cancel-confirmation-eyebrow">BOOKING CANCELLATION</p>
            <h2 id="cancel-confirmation-title">Cancel this booking?</h2>
            <p className="cancel-confirmation-deadline">
              {remainingCancellationDays === null
                ? "The remaining cancellation period could not be determined from the booking details."
                : `You have ${remainingCancellationDays} ${
                    remainingCancellationDays === 1 ? "day" : "days"
                  } remaining to cancel this booking.`}
            </p>
            <p className="cancel-confirmation-message">
              Are you sure you want to cancel this booking?
            </p>
            {cancellationError && (
              <p className="cancel-confirmation-error" role="alert">
                {cancellationError}
              </p>
            )}
            <div className="cancel-confirmation-actions">
              <button
                type="button"
                className="cancel-confirmation-reject"
                disabled={cancellationPending}
                onClick={() => {
                  setShowCancelConfirmation(false);
                  setCancellationError("");
                }}
              >
                Reject
              </button>
              <button
                type="button"
                className="cancel-confirmation-approve"
                disabled={cancellationPending}
                onClick={confirmCancellation}
              >
                {cancellationPending ? (
                  <>
                    <span
                      className="cancel-confirmation-spinner"
                      aria-hidden="true"
                    />
                    Cancelling...
                  </>
                ) : (
                  "Approve"
                )}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};

export default MyBookings;