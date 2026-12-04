import { useEffect, useRef, useState } from "react";
import axios from "axios";
import "../styles/GlobalAIChatbot.css";

const CHATBOT_API_BASE_URL = (
  import.meta.env.VITE_CHATBOT_API_URL ||
  "https://api-admin-rouge.vercel.app"
).replace(/\/+$/, "");
const CHATBOT_API_URL = `${CHATBOT_API_BASE_URL}/chatbot/ask`;
const MAX_MESSAGE_LENGTH = 1000;

const initialMessage = {
  id: "assistant-welcome",
  role: "assistant",
  content:
    "Hi! I’m Eventora AI. Ask me about event names, categories, dates, venues, or what’s happening today.",
  events: [],
};

const getEventField = (event, field) =>
  typeof event[field] === "string" && event[field].trim()
    ? event[field]
    : "";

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

function EventResult({ event, index }) {
  const status = getEventField(event, "status").toLowerCase();
  const date = getEventField(event, "date");
  const time = getEventField(event, "time");
  const venue = getEventField(event, "venue");
  const location = getEventField(event, "location");
  const category = getEventField(event, "category");
  const description = getEventField(event, "description");
  const timeRemaining = getEventField(event, "timeRemaining");
  const endedAt = getEventField(event, "endedAt");
  const name =
    getEventField(event, "name") || "Event details";

  return (
    <article
      className="ai-event-result"
      key={event.id || event._id || `${name}-${index}`}
    >
      <div className="ai-event-heading">
        <h4>{name}</h4>
        {status && (
          <span className="ai-event-status" data-status={status}>
            {getEventField(event, "status")}
          </span>
        )}
      </div>

      {category && <p className="ai-event-category">{category}</p>}
      {description && <p className="ai-event-description">{description}</p>}

      <dl className="ai-event-details">
        {date && (
          <div>
            <dt>Date</dt>
            <dd>{date}</dd>
          </div>
        )}
        {time && (
          <div>
            <dt>Time</dt>
            <dd>{time}</dd>
          </div>
        )}
        {venue && (
          <div>
            <dt>Venue</dt>
            <dd>{venue}</dd>
          </div>
        )}
        {location && (
          <div>
            <dt>Location</dt>
            <dd>{location}</dd>
          </div>
        )}
        {timeRemaining && (
          <div>
            <dt>Time remaining</dt>
            <dd>{timeRemaining}</dd>
          </div>
        )}
        {endedAt && (
          <div>
            <dt>Ended</dt>
            <dd>{endedAt}</dd>
          </div>
        )}
      </dl>
    </article>
  );
}

function GlobalAIChatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [isLaunching, setIsLaunching] = useState(false);
  const [messages, setMessages] = useState([initialMessage]);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState("");
  const launchTimerRef = useRef(null);
  const inputRef = useRef(null);
  const messagesEndRef = useRef(null);
  const messageIdRef = useRef(0);

  useEffect(
    () => () => {
      if (launchTimerRef.current) {
        window.clearTimeout(launchTimerRef.current);
      }
    },
    []
  );

  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus();
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      messagesEndRef.current?.scrollIntoView({
        behavior: reducedMotion ? "auto" : "smooth",
        block: "end",
      });
    }
  }, [isOpen, isSending, messages]);

  const toggleAssistant = () => {
    if (isOpen) {
      setIsOpen(false);
      return;
    }

    if (isLaunching) {
      return;
    }

    setIsLaunching(true);
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    launchTimerRef.current = window.setTimeout(
      () => {
        setIsLaunching(false);
        setIsOpen(true);
      },
      reducedMotion ? 0 : 850
    );
  };

  const sendMessage = async (event) => {
    event.preventDefault();
    const message = input.trim();

    if (!message || isSending || message.length > MAX_MESSAGE_LENGTH) {
      return;
    }

    const userMessage = {
      id: `user-${messageIdRef.current++}`,
      role: "user",
      content: message,
      events: [],
    };
    const history = messages
      .filter((item) => item.role === "user" || item.role === "assistant")
      .slice(-10)
      .map(({ role, content }) => ({ role, content }));

    setMessages((currentMessages) => [...currentMessages, userMessage]);
    setInput("");
    setError("");
    setIsSending(true);

    try {
      const response = await axios.post(CHATBOT_API_URL, {
        message,
        history,
      });
      const responseData = response.data;

      if (
        !responseData?.success ||
        typeof responseData.answer !== "string" ||
        !Array.isArray(responseData.events)
      ) {
        throw new Error(
          responseData?.message ||
            "The event assistant returned an invalid response."
        );
      }

      setMessages((currentMessages) => [
        ...currentMessages,
        {
          id: `assistant-${messageIdRef.current++}`,
          role: "assistant",
          content: responseData.answer,
          events: responseData.events.filter(
            (item) => item && typeof item === "object"
          ),
        },
      ]);
    } catch (requestError) {
      console.error("Event assistant request failed:", requestError);
      setError(
        requestError.response?.data?.message ||
          (requestError.response
            ? "The event assistant could not process your request. Please try again."
            : requestError.request
              ? "Could not connect to the event assistant. Please check your connection and try again."
              : requestError.message ||
                "The event assistant is unavailable. Please try again.")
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
              <span>Ask about events</span>
            </div>
            <button
              type="button"
              className="ai-assistant-close"
              aria-label="Close AI assistant"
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
                  <EventResult
                    event={event}
                    index={index}
                    key={event.id || event._id || `${event.name}-${index}`}
                  />
                ))}
              </div>
            ))}

            {isSending && (
              <div
                className="ai-chat-message ai-chat-message-assistant"
                role="status"
                aria-label="Assistant is responding"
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
            Event details are checked against the event database.
          </p>
        </section>
      ) : (
        <>
          {isLaunching && (
            <span className="ai-assistant-rocket" aria-hidden="true">
              🚀
            </span>
          )}
          <button
            type="button"
            className="ai-assistant-launcher"
            onClick={toggleAssistant}
            aria-label="Open Eventora AI assistant"
            aria-expanded={false}
            disabled={isLaunching}
          >
            <RobotIcon />
            <span className="ai-assistant-launcher-status"></span>
          </button>
        </>
      )}
    </div>
  );
}

export default GlobalAIChatbot;
