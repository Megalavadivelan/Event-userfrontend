import { useEffect, useRef, useState } from "react";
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
const BOOKING_CANCEL_API_URL = `${USER_API_BASE_URL}/booking/cancel`;
const MAX_MESSAGE_LENGTH = 1000;

const initialMessage = {
  id: "assistant-welcome",
  role: "assistant",
  content:
    "Hi! I’m Eventora AI. Ask me to find events by name or category, or ask about dates, times, venues, and countdowns.",
  events: [],
};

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
  const details = [
    ["Date", event.date],
    ["Time", event.time],
    ["Venue", event.venue],
    ["Location", event.location],
  ].filter(([, value]) => value);

  return (
    <article className="ai-event-card">
      <div className="ai-event-card-heading">
        <div>
          <h4>{event.name || "Event details"}</h4>
          {event.category && (
            <p className="ai-event-category">{event.category}</p>
          )}
        </div>
        {event.status && (
          <span
            className="ai-event-status"
            data-status={event.status.toLowerCase()}
          >
            {event.status}
          </span>
        )}
      </div>

      {event.description && (
        <p className="ai-event-description">{event.description}</p>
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

      if (
        !responseData?.success ||
        typeof responseData.answer !== "string" ||
        !Array.isArray(responseData.events)
      ) {
        responseMessage = "The event assistant returned an invalid response.";
        const requestError = new Error(responseMessage);
        requestError.status = response.status;
        requestError.responseMessage = responseMessage;
        throw requestError;
      }

      responseMessage = "Chatbot response received.";
      let assistantAnswer = responseData.answer;
      let assistantEvents = responseData.events.filter(
        (item) => item && typeof item === "object"
      );
      const cancellation = assistantEvents.find(
        (item) =>
          item.cancellationAction === "cancel" &&
          typeof item.bookingId === "string"
      );

      if (cancellation) {
        let cancellationStatus = null;
        let cancellationMessage = "Network request failed";
        try {
          const cancellationResponse = await fetch(
            `${BOOKING_CANCEL_API_URL}/${encodeURIComponent(
              cancellation.bookingId
            )}`,
            {
              method: "PATCH",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify({ timeZone }),
            }
          );
          cancellationStatus = cancellationResponse.status;
          let cancellationData;
          try {
            cancellationData = await cancellationResponse.json();
          } catch {
            cancellationData = null;
            cancellationMessage =
              cancellationResponse.statusText ||
              "The response body was not valid JSON.";
          }

          if (!cancellationResponse.ok || !cancellationData?.success) {
            cancellationMessage =
              cancellationData?.message ||
              cancellationResponse.statusText ||
              "The cancellation could not be completed.";
            const cancellationError = new Error(cancellationMessage);
            cancellationError.status = cancellationResponse.status;
            cancellationError.responseMessage = cancellationMessage;
            throw cancellationError;
          }

          assistantAnswer = `Your booking for ${cancellation.name} has been cancelled. Eventora does not currently list or process a refund policy, so please contact the Eventora team if you have refund questions. Thank you for choosing Eventora!`;
        } catch (cancellationError) {
          logHttpFailure({
            method: "PATCH",
            url: `${BOOKING_CANCEL_API_URL}/${encodeURIComponent(
              cancellation.bookingId
            )}`,
            status: cancellationError.status ?? cancellationStatus,
            responseMessage:
              cancellationError.responseMessage ||
              sanitizeResponseMessage(
                cancellationError.message,
                cancellationMessage
              ),
          });
          assistantAnswer = cancellationError.status
            ? `I couldn't complete the cancellation. ${cancellationError.responseMessage || "The booking was not confirmed as cancelled."} Please check My Bookings for the current status.`
            : "I couldn't verify whether the cancellation completed because the request failed. Please check My Bookings before trying again.";
        }
        assistantEvents = [];
      }

      setMessages((currentMessages) => [
        ...currentMessages,
        {
          id: `assistant-${messageIdRef.current++}`,
          role: "assistant",
          content: assistantAnswer,
          events: assistantEvents,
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
                <div className="ai-message-bubble">{message.content}</div>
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
          onClick={() => setIsOpen(true)}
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
