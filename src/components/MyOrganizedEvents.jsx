import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { Link, useNavigate } from "react-router-dom";
import "../styles/MyOrganizedEvents.css";

const API_URL = "https://event-userbackend.vercel.app/organizer-requests";

const EMPTY_FORM = {
  organizerName: "",
  email: "",
  phone: "",
  eventName: "",
  description: "",
  eventDate: "",
  location: "",
  expectedParticipants: "",
  category: "",
  ticketFee: "",
  estimatedBudget: "",
};

const CATEGORIES = [
  "Technology",
  "Music",
  "Sports",
  "Education",
  "Business",
  "Cultural",
  "Workshop",
  "Entertainment",
  "Other",
];

const getEventStatus = (eventDate) => {
  if (!eventDate) {
    return { label: "Date unavailable", completed: false };
  }

  const dateOnly = String(eventDate).slice(0, 10);
  const eventDay = new Date(`${dateOnly}T00:00:00`);

  if (Number.isNaN(eventDay.getTime())) {
    return { label: "Date unavailable", completed: false };
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const daysUntil = Math.round(
    (eventDay.getTime() - today.getTime()) / 86400000
  );

  if (daysUntil < 0) {
    return { label: "Completed", completed: true };
  }

  if (daysUntil === 0) {
    return { label: "Today", completed: false };
  }

  return {
    label: `${daysUntil} ${daysUntil === 1 ? "day" : "days"} to go`,
    completed: false,
  };
};

const formatDate = (eventDate) => {
  if (!eventDate) {
    return "Date unavailable";
  }

  const dateOnly = String(eventDate).slice(0, 10);
  const parsedDate = new Date(`${dateOnly}T00:00:00`);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Date unavailable";
  }

  return parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getTodayInputDate = () => {
  const today = new Date();
  today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
  return today.toISOString().slice(0, 10);
};

const toEditForm = (request) => ({
  organizerName: request.organizerName || "",
  email: request.email || "",
  phone: request.phone || "",
  eventName: request.eventName || "",
  description: request.description || "",
  eventDate: request.eventDate
    ? String(request.eventDate).slice(0, 10)
    : "",
  location: request.location || "",
  expectedParticipants: String(request.expectedParticipants ?? ""),
  category: request.category || "",
  ticketFee: String(request.ticketFee ?? ""),
  estimatedBudget: String(request.estimatedBudget ?? ""),
});

function MyOrganizedEvents() {
  const navigate = useNavigate();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [editingRequest, setEditingRequest] = useState(null);
  const [editForm, setEditForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [editError, setEditError] = useState("");

  const fetchRequests = useCallback(async () => {
    const token = localStorage.getItem("token");

    if (!token) {
      localStorage.removeItem("user");
      navigate("/login", { replace: true });
      return;
    }

    try {
      const response = await axios.get(`${API_URL}/mine`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.data?.success || !Array.isArray(response.data.requests)) {
        setRequests([]);
        setLoadError(
          response.data?.message ||
            "The organized events response was not in the expected format."
        );
        return;
      }

      setRequests(response.data.requests);
    } catch (error) {
      setRequests([]);
      const message =
        error.response?.data?.message ||
        "Unable to load your organized events. Please try again.";

      console.error("Failed to load organized events:", message);

      if (error.response?.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/login", { replace: true });
        return;
      }

      setLoadError(message);
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    // Load requests asynchronously after the page mounts.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchRequests();
  }, [fetchRequests]);

  const beginEditing = (request) => {
    setEditingRequest(request);
    setEditForm(toEditForm(request));
    setEditError("");
  };

  const handleEditChange = (event) => {
    const { name, value } = event.target;
    setEditForm((current) => ({ ...current, [name]: value }));
  };

  const handleSave = async (event) => {
    event.preventDefault();

    if (!editingRequest || saving) {
      return;
    }

    const requestId = editingRequest._id || editingRequest.id;
    const token = localStorage.getItem("token");

    if (!token) {
      localStorage.removeItem("user");
      navigate("/login", { replace: true });
      return;
    }

    if (!requestId) {
      setEditError("This request is missing its ID and cannot be updated.");
      return;
    }

    setSaving(true);
    setEditError("");

    try {
      const response = await axios.patch(
        `${API_URL}/${encodeURIComponent(requestId)}`,
        editForm,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (!response.data?.success || !response.data.request) {
        setEditError(
          response.data?.message ||
            "The server did not confirm that the event was updated."
        );
        return;
      }

      setRequests((current) =>
        current.map((request) =>
          (request._id || request.id) === requestId
            ? response.data.request
            : request
        )
      );
      setEditingRequest(null);
    } catch (error) {
      const message =
        error.response?.data?.message ||
        "Unable to update this event. Please try again.";

      console.error("Failed to update organized event:", message);

      if (error.response?.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/login", { replace: true });
        return;
      }

      setEditError(message);
    } finally {
      setSaving(false);
    }
  };

  const retryLoading = () => {
    setLoading(true);
    setLoadError("");
    fetchRequests();
  };

  return (
    <main className="my-organized-events-page">
      <div className="my-organized-events-container">
        <header className="my-organized-events-header">
          <div>
            <p className="my-organized-events-eyebrow">EVENT ORGANIZER PORTAL</p>
            <h1>My Organized Events</h1>
            <p>Manage the event proposals you have submitted.</p>
          </div>
          <Link className="my-organized-events-new-button" to="/organizereq">
            Organize Another Event <span aria-hidden="true">→</span>
          </Link>
        </header>

        {loading ? (
          <div className="my-organized-events-state" role="status">
            Loading your organized events...
          </div>
        ) : loadError ? (
          <div className="my-organized-events-state is-error" role="alert">
            <p>{loadError}</p>
            <button type="button" onClick={retryLoading}>
              Try Again
            </button>
          </div>
        ) : requests.length === 0 ? (
          <div className="my-organized-events-state">
            <h2>No organized events yet</h2>
            <p>Event requests you submit will appear here.</p>
            <Link to="/organizereq">Submit an event request →</Link>
          </div>
        ) : (
          <div className="my-organized-events-list">
            {requests.map((request, index) => {
              const status = getEventStatus(request.eventDate);
              const requestId = request._id || request.id || index;

              return (
                <article className="organized-event-card" key={requestId}>
                  <div className="organized-event-card-header">
                    <div>
                      <p className="organized-event-category">
                        {request.category || "EVENT"}
                      </p>
                      <h2>{request.eventName || "Untitled event"}</h2>
                    </div>
                    <span
                      className={`organized-event-status${
                        status.completed ? " is-completed" : ""
                      }`}
                    >
                      {status.label}
                    </span>
                  </div>

                  <div className="organized-event-details">
                    <p>
                      <span>Date</span>
                      <strong>{formatDate(request.eventDate)}</strong>
                    </p>
                    <p>
                      <span>Location</span>
                      <strong>{request.location || "Not specified"}</strong>
                    </p>
                    <p>
                      <span>Expected participants</span>
                      <strong>{request.expectedParticipants || "Not specified"}</strong>
                    </p>
                    <p>
                      <span>Ticket fee</span>
                      <strong>
                        {request.ticketFee === 0 || request.ticketFee
                          ? `₹${request.ticketFee}`
                          : "Not specified"}
                      </strong>
                    </p>
                  </div>

                  {request.description && (
                    <p className="organized-event-description">
                      {request.description}
                    </p>
                  )}

                  {!status.completed && (
                    <button
                      type="button"
                      className="organized-event-edit-button"
                      onClick={() => beginEditing(request)}
                    >
                      Edit Event Details
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>

      {editingRequest && (
        <div
          className="organized-event-edit-overlay"
          onClick={(event) => {
            if (event.target === event.currentTarget && !saving) {
              setEditingRequest(null);
            }
          }}
        >
          <form
            className="organized-event-edit-form"
            onSubmit={handleSave}
            aria-labelledby="organized-event-edit-title"
          >
            <button
              type="button"
              className="organized-event-edit-close"
              aria-label="Close event editor"
              onClick={() => setEditingRequest(null)}
              disabled={saving}
            >
              ×
            </button>
            <p className="my-organized-events-eyebrow">UPDATE YOUR PROPOSAL</p>
            <h2 id="organized-event-edit-title">Edit Event Details</h2>

            {editError && (
              <p className="organized-event-edit-error" role="alert">
                {editError}
              </p>
            )}

            <div className="organized-event-edit-grid">
              <label>
                Organizer name *
                <input
                  name="organizerName"
                  value={editForm.organizerName}
                  onChange={handleEditChange}
                  required
                />
              </label>
              <label>
                Email *
                <input
                  type="email"
                  name="email"
                  value={editForm.email}
                  onChange={handleEditChange}
                  required
                />
              </label>
              <label>
                Phone *
                <input
                  type="tel"
                  name="phone"
                  value={editForm.phone}
                  onChange={handleEditChange}
                  required
                />
              </label>
              <label>
                Event name *
                <input
                  name="eventName"
                  value={editForm.eventName}
                  onChange={handleEditChange}
                  required
                />
              </label>
              <label>
                Category *
                <select
                  name="category"
                  value={editForm.category}
                  onChange={handleEditChange}
                  required
                >
                  <option value="">Select category</option>
                  {CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Event date *
                <input
                  type="date"
                  name="eventDate"
                  value={editForm.eventDate}
                  onChange={handleEditChange}
                  min={getTodayInputDate()}
                  required
                />
              </label>
              <label>
                Location *
                <input
                  name="location"
                  value={editForm.location}
                  onChange={handleEditChange}
                  required
                />
              </label>
              <label>
                Expected participants *
                <input
                  type="number"
                  name="expectedParticipants"
                  min="1"
                  value={editForm.expectedParticipants}
                  onChange={handleEditChange}
                  required
                />
              </label>
              <label>
                Ticket fee (₹) *
                <input
                  type="number"
                  name="ticketFee"
                  min="0"
                  value={editForm.ticketFee}
                  onChange={handleEditChange}
                  required
                />
              </label>
              <label>
                Estimated budget (₹)
                <input
                  type="number"
                  name="estimatedBudget"
                  min="0"
                  value={editForm.estimatedBudget}
                  onChange={handleEditChange}
                />
              </label>
              <label className="organized-event-edit-description">
                Description *
                <textarea
                  name="description"
                  rows="4"
                  value={editForm.description}
                  onChange={handleEditChange}
                  required
                />
              </label>
            </div>

            <div className="organized-event-edit-actions">
              <button
                type="button"
                className="organized-event-cancel-button"
                onClick={() => setEditingRequest(null)}
                disabled={saving}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="organized-event-save-button"
                disabled={saving}
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}

export default MyOrganizedEvents;
