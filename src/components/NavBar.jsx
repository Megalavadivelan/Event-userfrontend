import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import "../styles/NavBar.css";
import AddCommentModal from "./AddCommentModal.jsx";

const API_URL = "https://event-userbackend.vercel.app";

const getStoredUser = () => {
  const storedUser = localStorage.getItem("user");

  if (!storedUser) {
    return null;
  }

  try {
    return JSON.parse(storedUser);
  } catch (error) {
    console.error("Failed to read navbar profile:", error);
    return null;
  }
};

const getUserInitials = (user) => {
  const name = user?.name || user?.username || "";
  const initials = name
    .trim()
    .split(/\s+/)
    .map((part) => part.charAt(0))
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return initials || "U";
};

const Navbar = () => {
  const [eventOpen, setEventOpen] = useState(false);
  const [profileUser, setProfileUser] = useState(getStoredUser);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [failedProfileImage, setFailedProfileImage] = useState("");
  const navigate = useNavigate();
  const profileImageUrl =
    profileUser?.profileImage || profileUser?.image || "";

  useEffect(() => {
    const refreshProfile = () => {
      setProfileUser(getStoredUser());
    };

    window.addEventListener("user-profile-updated", refreshProfile);
    window.addEventListener("storage", refreshProfile);

    return () => {
      window.removeEventListener("user-profile-updated", refreshProfile);
      window.removeEventListener("storage", refreshProfile);
    };
  }, []);

  // =====================================================
  // SIGN OUT
  // =====================================================

  const handleSignOut = async () => {
    try {
      const storedUser = localStorage.getItem("user");
      const token = localStorage.getItem("token");

      if (storedUser) {
        const userData = JSON.parse(storedUser);

        if (userData?.id) {
          try {
            await axios.post(
              `${API_URL}/loginhistory/logout`,
              {
                userId: userData.id,
              },
              {
                headers: token
                  ? {
                      Authorization: `Bearer ${token}`,
                    }
                  : {},
              }
            );
          } catch (logoutApiError) {
            console.error(
              "Logout history API Error:",
              logoutApiError.response?.data ||
                logoutApiError.message
            );
          }
        }
      }
    } catch (error) {
      console.error("Logout Error:", error);
    } finally {
      // =================================================
      // CLEAR ALL FRONTEND LOGIN DATA
      // =================================================

      localStorage.removeItem("user");
      localStorage.removeItem("token");

      // Clear possible session data too
      sessionStorage.clear();

      // =================================================
      // GO TO LOGIN AND REMOVE PREVIOUS HISTORY
      // =================================================

      navigate("/login", {
        replace: true,
      });
    }
  };

  return (
    <nav className="navbar">

      {/* BACKGROUND SPARKLES */}
      <div className="navbar-background">
        <span className="nav-star star-1">✦</span>
        <span className="nav-star star-2">✦</span>
        <span className="nav-star star-3">✦</span>
        <span className="nav-star star-4">✦</span>
        <span className="nav-star star-5">✦</span>

        <span className="nav-glow glow-left"></span>
        <span className="nav-glow glow-right"></span>
      </div>

      {/* LOGO */}
      <div
        className="navbar-logo"
        onClick={() => navigate("/user-dashboard")}
      >
        <span className="logo-star">✦</span>
        <span className="logo-text">Eventora</span>
      </div>

      {/* NAVIGATION LINKS */}
      <div className="navbar-links">

        {/* HOME */}
        <Link to="/home" className="nav-link">
          Home
        </Link>

        {/* EVENTS */}
        <Link to="/events" className="nav-link">
          Events
        </Link>

        {/* ORGANIZE EVENTS */}
        <Link
          to="/organizereq"
          className="nav-link"
        >
          Organize Events
        </Link>

        {/* ABOUT */}
        <Link to="/about" className="nav-link">
          About
        </Link>

        {/* MORE DROPDOWN */}
        <div
          className="events-dropdown"
          onMouseEnter={() => setEventOpen(true)}
          onMouseLeave={() => setEventOpen(false)}
        >
          <button
            type="button"
            className="events-button"
            onClick={() =>
              setEventOpen(!eventOpen)
            }
          >
            More

            <span
              className={`dropdown-arrow ${
                eventOpen ? "arrow-up" : ""
              }`}
            >
              ▾
            </span>
          </button>

          {eventOpen && (
            <div className="events-menu">
              <Link
                to="/contact"
                className="dropdown-item"
              >
                Contacts
              </Link>

              <Link
                to="/mybookings"
                className="dropdown-item"
              >
                My Bookings
              </Link>

              <button
                type="button"
                className="dropdown-item dropdown-item-button"
                onClick={() => {
                  setEventOpen(false);
                  setCommentsOpen(true);
                }}
              >
                Comments
              </button>

            </div>
          )}
        </div>

        {/* PROFILE AVATAR */}
        <Link
          to="/profile"
          className="navbar-profile-avatar"
          aria-label="Go to your profile"
          title="Profile"
        >
          {profileImageUrl && failedProfileImage !== profileImageUrl ? (
            <img
              src={profileImageUrl}
              alt=""
              onError={() => setFailedProfileImage(profileImageUrl)}
            />
          ) : profileUser?.avatarType === "boy" ? (
            <span aria-hidden="true">👨🏻</span>
          ) : profileUser?.avatarType === "girl" ? (
            <span aria-hidden="true">👩🏻</span>
          ) : (
            <span aria-hidden="true">{getUserInitials(profileUser)}</span>
          )}
        </Link>

        {/* SIGN OUT */}
        <button
          type="button"
          className="signout-button"
          onClick={handleSignOut}
          aria-label="Sign out"
          title="Sign out"
        >
          <span aria-hidden="true">→</span>
        </button>

      </div>

      {commentsOpen && (
        <AddCommentModal
          user={profileUser}
          onClose={() => setCommentsOpen(false)}
        />
      )}
    </nav>
  );
};

export default Navbar;