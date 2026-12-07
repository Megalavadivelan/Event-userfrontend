import "../styles/TicketAvailability.css";
import { formatEventPrice } from "../utils/eventPrice.js";

const formatCount = (value) =>
  value !== undefined &&
  value !== null &&
  value !== "" &&
  Number.isFinite(Number(value))
    ? Number(value).toLocaleString("en-IN")
    : "—";

const TicketAvailability = ({
  event,
  showPrice = false,
  compact = false,
  overlay = false,
}) => {
  const availabilityLabel =
    event?.availabilityLabel || "Availability unavailable";
  const labelClass = availabilityLabel
    .toLowerCase()
    .replace(/\s+/g, "-");

  if (compact) {
    const status = {
      "sold out": "SOLD OUT",
      "filling fast": "FILLING FAST",
    }[availabilityLabel.trim().toLowerCase()];

    if (!status) {
      return null;
    }

    return (
      <span
        className={`ticket-availability-badge ${labelClass}${
          overlay ? " ticket-availability-badge-overlay" : ""
        }`}
        role="status"
      >
        {status}
      </span>
    );
  }

  return (
    <section className="ticket-availability" aria-label="Ticket availability">
      <div className="ticket-availability-heading">
        <span>Ticket Availability</span>
        <strong className={`ticket-availability-label ${labelClass}`}>
          {availabilityLabel}
        </strong>
      </div>
      <div className="ticket-availability-grid">
        <div className="ticket-availability-item">
          <span>Total Tickets</span>
          <strong>{formatCount(event?.totalTickets)}</strong>
        </div>
        <div className="ticket-availability-item">
          <span>Booked Tickets</span>
          <strong>{formatCount(event?.bookedTickets)}</strong>
        </div>
        <div className="ticket-availability-item">
          <span>Remaining Tickets</span>
          <strong>{formatCount(event?.remainingTickets)}</strong>
        </div>
        {showPrice && (
          <div className="ticket-availability-item">
            <span>Ticket Price</span>
            <strong>{formatEventPrice(event)}</strong>
          </div>
        )}
      </div>
    </section>
  );
};

export default TicketAvailability;
