import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import "../styles/EventoraAIChatbot.css";
import {
  logHttpFailure,
  sanitizeResponseMessage,
} from "../services/httpDiagnostics.js";

const USER_API_BASE_URL = (
  import.meta.env.VITE_USER_API_URL ||
  "https://event-userbackend.vercel.app"
).replace(/\/+$/, "");
const CHATBOT_API_URL = `${USER_API_BASE_URL}/chatbot/ask`;
const MAX_MESSAGE_LENGTH = 1000;

const getWelcomeMessage = () => {
  let username = "";

  try {
    const user = JSON.parse(localStorage.getItem("user") || "null");
    username = String(
      user?.name || user?.username || user?.userName || ""
    ).trim();
  } catch {
    username = "";
  }

  return {
    id: "assistant-welcome",
    role: "assistant",
    content: username
      ? `Hi, ${username}! 👋\n\nHow may I help you?`
      : "Hi! 👋\n\nHow may I help you?",
    events: [],
    categories: [],
  };
};

const initialMessage = getWelcomeMessage();

function renderAssistantContent(content) {
  const linkPattern =
    /(\[(?:[^\]]+)\]\(\/(?:events|contact)\/?\)|\/(?:events|contact)\/?|\b(?:events page|contact page|contact us)\b|\b(?:visit|go to|browse|explore|view|check out|see)\s+(?:(?:the|our)\s+)?events?\b)/gi;

  return String(content).split(linkPattern).map((part, index) => {
    const markdownLink = part.match(
      /^\[([^\]]+)\]\((\/(?:events|contact)\/?)\)$/i
    );
    const route = part.match(/^\/(events|contact)\/?$/i);
    const pageName = part.match(/^(events|contact)(?: page| us)$/i);
    const eventGuidance = part.match(/\bevents?\b/i);
    const to =
      markdownLink?.[2] ||
      (route ? `/${route[1].toLowerCase()}` : "") ||
      (pageName
        ? `/${pageName[1].toLowerCase()}`
        : eventGuidance
          ? "/events"
          : "");
    const label = markdownLink?.[1] || part;

    return to ? (
      <Link className="ai-message-link" key={index} to={to}>
        {label}
      </Link>
    ) : (
      part
    );
  });
}

function CategoryList({ categories }) {
  if (!categories.length) {
    return null;
  }

  return (
    <div className="ai-category-list" aria-label="Available event categories">
      <h4>Available categories</h4>
      <ul>
        {categories.map((category, index) => (
          <li key={`${category}-${index}`}>{category}</li>
        ))}
      </ul>
    </div>
  );
}

function RobotIcon() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path
        d="M24 7v5"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="3"
      />
      <circle cx="24" cy="5" r="2.5" fill="currentColor" />
      <rect
        x="9"
        y="13"
        width="30"
        height="25"
        rx="9"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
      />
      <circle cx="19" cy="24" r="2.5" fill="currentColor" />
      <circle cx="29" cy="24" r="2.5" fill="currentColor" />
      <path
        d="M18 31c3.5 3 8.5 3 12 0"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="2.5"
      />
    </svg>
  );
}

function SendIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M4 12 20 4l-5 16-3-7-8-1Zm8 1 8-9"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  );
}

function EventCard({ event }) {
  const eventName = event.name || event.eventName || event.title;
  const totalBookedTickets =
    event.totalBookedTickets ?? event.bookedTickets;
  const availabilityStatus =
    event.availabilityLabel ||
    event.ticketAvailabilityStatus ||
    event.ticketStatus ||
    (String(event.status || "").trim().toLowerCase() === "sold out"
      ? event.status
      : "");
  const isSoldOut =
    String(availabilityStatus).trim().toLowerCase() === "sold out";
  const details = [
    ["Date", event.date],
    ["Time", event.time],
    ["Venue", event.venue],
    ["Location", event.location],
  ].filter(([, value]) => value);
  const ticketCounts = [
    ["Total Tickets", event.totalTickets],
    ["Total Booked Tickets", totalBookedTickets],
    ["Remaining Tickets", event.remainingTickets],
  ].filter(([, value]) => value !== undefined && value !== null && value !== "");

  return (
    <article className="ai-event-card">
      <div className="ai-event-card-heading">
        <div>
          <h4>{eventName || "Event details"}</h4>
          {event.category && (
            <p className="ai-event-category">{event.category}</p>
          )}
        </div>
        {availabilityStatus && (
          <span
            className={`ai-event-status ${
              isSoldOut ? "ai-event-status-sold-out" : ""
            }`}
            data-status={String(availabilityStatus).toLowerCase()}
          >
            {isSoldOut ? "SOLD OUT" : availabilityStatus}
          </span>
        )}
      </div>

      {event.description && (
        <p className="ai-event-description">{event.description}</p>
      )}

      {ticketCounts.length > 0 && (
        <dl className="ai-event-ticket-counts">
          {ticketCounts.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{String(value)}</dd>
            </div>
          ))}
        </dl>
      )}

      {details.length > 0 && (
        <dl className="ai-event-details">
          {details.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      )}

      {event.countdown && (
        <p className="ai-event-countdown">{event.countdown}</p>
      )}
    </article>
  );
}

function EventoraAIChatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([initialMessage]);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef(null);
  const messagesEndRef = useRef(null);
  const messageIdRef = useRef(0);

  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus();
    }
  }, [isOpen]);

  useEffect(() => {
    const textarea = inputRef.current;
    if (!textarea) {
      return;
    }

    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 100)}px`;
    textarea.style.overflowY = textarea.scrollHeight > 100 ? "auto" : "hidden";
  }, [input, isOpen]);

  useEffect(() => {
    if (isOpen) {
      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      messagesEndRef.current?.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "end",
      });
    }
  }, [isOpen, isSending, messages]);

  const sendMessage = async (event) => {
    event.preventDefault();
    const message = input.trim();

    if (!message || isSending || message.length > MAX_MESSAGE_LENGTH) {
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) {
      setError("Please sign in again to use Eventora AI.");
      return;
    }

    const userMessage = {
      id: `user-${messageIdRef.current++}`,
      role: "user",
      content: message,
      events: [],
      categories: [],
    };
    const history = messages
      .filter(
        (item) =>
          item.id !== initialMessage.id &&
          (item.role === "user" || item.role === "assistant")
      )
      .slice(-10)
      .map(({ role, content, events }) => {
        const eventIds =
          role === "assistant"
            ? events
                .slice(0, 2)
                .map((item) => String(item?._id || ""))
                .filter(Boolean)
            : [];
        const bookingIds =
          role === "assistant"
            ? events
                .slice(0, 2)
                .map((item) => String(item?.bookingId || ""))
                .filter(Boolean)
            : [];
        return {
          role,
          content,
          ...(eventIds.length ? { eventIds } : {}),
          ...(bookingIds.length ? { bookingIds } : {}),
        };
      });

    setMessages((currentMessages) => [...currentMessages, userMessage]);
    setError("");
    setIsSending(true);

    let responseStatus = null;
    let responseMessage = "Network request failed";
    const timeZone =
      Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

    try {
      const response = await fetch(CHATBOT_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          message,
          history,
          timeZone,
        }),
      });
      responseStatus = response.status;
      let responseData;

      try {
        responseData = await response.json();
      } catch {
        responseData = null;
        responseMessage =
          response.statusText || "The response body was not valid JSON.";
      }

      if (!response.ok) {
        responseMessage =
          responseData?.message ||
          response.statusText ||
          "The event assistant is unavailable.";
        const requestError = new Error(responseMessage);
        requestError.status = response.status;
        requestError.responseMessage = responseMessage;
        throw requestError;
      }

      if (typeof responseData?.answer !== "string") {
        responseMessage =
          responseData?.message ||
          "The event assistant returned an invalid response.";
        const requestError = new Error(responseMessage);
        requestError.status = response.status;
        requestError.responseMessage = responseMessage;
        throw requestError;
      }

      responseMessage = "Chatbot response received.";
      const assistantAnswer = responseData.answer;
      const responseBody =
        responseData.data && typeof responseData.data === "object"
          ? responseData.data
          : responseData;
      const assistantEvents = (Array.isArray(responseBody.events)
        ? responseBody.events
        : Array.isArray(responseData.events)
          ? responseData.events
        : []
      ).filter(
        (item) =>
          item &&
          typeof item === "object" &&
          !item.cancellationAction
      );
      const rawCategories =
        responseBody.categories ||
        responseBody.availableCategories ||
        responseBody.availableEventCategories ||
        responseData.categories ||
        responseData.availableCategories ||
        responseData.availableEventCategories ||
        [];
      const assistantCategories = Array.isArray(rawCategories)
        ? rawCategories
            .map((category) =>
              typeof category === "string"
                ? category
                : category?.name ||
                  category?.category ||
                  category?.title ||
                  category?.label ||
                  ""
            )
            .filter((category) => typeof category === "string" && category)
        : [];

      setMessages((currentMessages) => [
        ...currentMessages,
        {
          id: `assistant-${messageIdRef.current++}`,
          role: "assistant",
          content: assistantAnswer,
          events: assistantEvents,
          categories: assistantCategories,
        },
      ]);
      setInput("");
    } catch (requestError) {
      logHttpFailure({
        method: "POST",
        url: CHATBOT_API_URL,
        status: requestError.status ?? responseStatus,
        responseMessage:
          requestError.responseMessage ||
          sanitizeResponseMessage(requestError.message, responseMessage),
      });
      setMessages((currentMessages) =>
        currentMessages.filter((item) => item.id !== userMessage.id)
      );
      setError(
        requestError.message ||
          "The event assistant could not process your request."
      );
    } finally {
      setIsSending(false);
    }
  };

  const handleInputKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  };

  return (
    <div className="ai-assistant-root">
      {isOpen ? (
        <section
          className="ai-assistant-panel"
          aria-label="Eventora AI assistant"
          role="dialog"
          aria-modal="false"
        >
          <header className="ai-assistant-header">
            <div className="ai-assistant-avatar">
              <RobotIcon />
            </div>
            <div className="ai-assistant-title">
              <strong>Eventora AI</strong>
              <span>Find events from Eventora</span>
            </div>
            <button
              type="button"
              className="ai-assistant-close"
              aria-label="Close Eventora AI"
              onClick={() => setIsOpen(false)}
            >
              <span aria-hidden="true">×</span>
            </button>
          </header>

          <div className="ai-assistant-messages" role="log" aria-live="polite">
            {messages.map((message) => (
              <div
                className={`ai-chat-message ai-chat-message-${message.role}`}
                key={message.id}
              >
                <div className="ai-message-bubble">
                  {message.role === "assistant"
                    ? renderAssistantContent(message.content)
                    : message.content}
                </div>
                {message.role === "assistant" && (
                  <CategoryList categories={message.categories || []} />
                )}
                {message.events?.map((event, index) => (
                  <EventCard
                    event={event}
                    key={event._id || `${event.name}-${index}`}
                  />
                ))}
              </div>
            ))}

            {isSending && (
              <div
                className="ai-chat-message ai-chat-message-assistant"
                role="status"
                aria-label="Eventora AI is responding"
              >
                <div className="ai-message-bubble ai-typing-indicator">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {error && (
            <p className="ai-assistant-error" role="alert">
              {error}
            </p>
          )}

          <form className="ai-assistant-composer" onSubmit={sendMessage}>
            <textarea
              ref={inputRef}
              value={input}
              onChange={(event) =>
                setInput(event.target.value.slice(0, MAX_MESSAGE_LENGTH))
              }
              onKeyDown={handleInputKeyDown}
              maxLength={MAX_MESSAGE_LENGTH}
              rows={1}
              placeholder="Ask about an event..."
              aria-label="Message the Eventora AI assistant"
              disabled={isSending}
            />
            <button
              type="submit"
              className="ai-assistant-send"
              aria-label="Send message"
              disabled={!input.trim() || isSending}
            >
              <SendIcon />
            </button>
          </form>
          <p className="ai-assistant-disclaimer">
            Answers are based on events in the Eventora database.
          </p>
        </section>
      ) : (
        <button
          type="button"
          className="ai-assistant-launcher"
          onClick={() => {
            const welcomeMessage = getWelcomeMessage();
            setMessages((currentMessages) =>
              currentMessages.map((message) =>
                message.id === welcomeMessage.id ? welcomeMessage : message
              )
            );
            setIsOpen(true);
          }}
          aria-label="Open Eventora AI assistant"
          aria-expanded={isOpen}
        >
          <RobotIcon />
          <span className="ai-assistant-launcher-status"></span>
        </button>
      )}
    </div>
  );
}

export default EventoraAIChatbot;
