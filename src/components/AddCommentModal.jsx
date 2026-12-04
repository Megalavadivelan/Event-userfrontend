import { useEffect, useState } from "react";
import axios from "axios";
import "../styles/AddCommentModal.css";

const COMMENTS_API_URL = "https://event-userbackend.vercel.app/comments/create";
const MAX_COMMENT_WORDS = 100;

const countWords = (text) =>
  text.trim() ? text.trim().split(/\s+/).length : 0;

function AddCommentModal({ user, onClose }) {
  const [name, setName] = useState(user?.name || user?.username || "");
  const [email, setEmail] = useState(user?.email || user?.userEmail || "");
  const [role, setRole] = useState("");
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const wordCount = countWords(comment);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !submitting) {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, submitting]);

  const handleCommentChange = (event) => {
    const nextComment = event.target.value;

    if (countWords(nextComment) > MAX_COMMENT_WORDS) {
      setComment(
        nextComment.trim().split(/\s+/).slice(0, MAX_COMMENT_WORDS).join(" ")
      );
    } else {
      setComment(nextComment);
    }

    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (submitting || submitted) {
      return;
    }

    const token = localStorage.getItem("token");

    if (!token) {
      setError("Your session has expired. Please sign in again.");
      return;
    }

    if (!name.trim() || !email.trim()) {
      setError("Please enter your name and email.");
      return;
    }

    if (wordCount < 1 || wordCount > MAX_COMMENT_WORDS) {
      setError(`Please enter a comment of 1-${MAX_COMMENT_WORDS} words.`);
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const response = await axios.post(
        COMMENTS_API_URL,
        {
          name: name.trim(),
          email: email.trim(),
          role,
          comment: comment.trim(),
          profileImage: user?.profileImage || user?.image || "",
          avatarType: user?.avatarType || "person",
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (!response.data?.success) {
        throw new Error(
          response.data?.message || "The comment could not be submitted."
        );
      }

      window.dispatchEvent(new Event("community-comment-created"));
      setSubmitted(true);
    } catch (requestError) {
      const errorMessage =
        requestError.response?.data?.message ||
        requestError.message ||
        "Unable to submit your comment. Please try again.";

      console.error("Comment submission failed:", errorMessage);
      setError(errorMessage);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="add-comment-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !submitting) {
          onClose();
        }
      }}
    >
      <section
        className="add-comment-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-comment-title"
      >
        <button
          type="button"
          className="add-comment-close"
          aria-label="Close comments dialog"
          onClick={onClose}
          disabled={submitting}
        >
          ×
        </button>

        <p className="add-comment-eyebrow">EVENTORA COMMUNITY</p>
        <h2 id="add-comment-title">Add a Comment</h2>
        <p className="add-comment-intro">
          Share your thoughts with the Eventora community.
        </p>

        {submitted ? (
          <div className="add-comment-success" role="status" aria-live="polite">
            <span aria-hidden="true">✓</span>
            <h3>Comment submitted!</h3>
            <p>Thanks for sharing your thoughts.</p>
            <button type="button" onClick={onClose}>
              Done
            </button>
          </div>
        ) : (
          <form className="add-comment-form" onSubmit={handleSubmit}>
            <label>
              Name
              <input
                type="text"
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  setError("");
                }}
                autoComplete="name"
                required
              />
            </label>

            <label>
              Email
              <input
                type="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setError("");
                }}
                autoComplete="email"
                required
              />
            </label>

            <label>
              Role
              <select
                value={role}
                onChange={(event) => {
                  setRole(event.target.value);
                  setError("");
                }}
                required
              >
                <option value="" disabled>
                  Select your role
                </option>
                <option value="user">User</option>
                <option value="organizer">Organizer</option>
              </select>
            </label>

            <label>
              Comment
              <textarea
                value={comment}
                onChange={handleCommentChange}
                rows="5"
                placeholder="Write your comment (up to 100 words)"
                aria-describedby="add-comment-word-count"
                required
              />
            </label>
            <p
              id="add-comment-word-count"
              className="add-comment-word-count"
              aria-live="polite"
            >
              {wordCount}/{MAX_COMMENT_WORDS} words
            </p>

            {error && (
              <p className="add-comment-error" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="add-comment-submit"
              disabled={submitting || !role || wordCount === 0}
            >
              {submitting ? "Submitting..." : "Submit Comment"}
            </button>
          </form>
        )}
      </section>
    </div>
  );
}

export default AddCommentModal;
