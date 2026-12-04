
import { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import "../styles/Profile.css";

const PROFILE_API_URL = "http://localhost:2005";

const saveUserToStorage = (updatedUser) => {
  localStorage.setItem("user", JSON.stringify(updatedUser));
  window.dispatchEvent(new Event("user-profile-updated"));
};

const BoyAvatar = () => (
  <svg viewBox="0 0 120 120" role="img" aria-label="Boy avatar">
    <circle cx="60" cy="60" r="58" fill="#a855f7" />
    <circle cx="60" cy="48" r="25" fill="#f2c4a4" />
    <path d="M36 42c2-20 13-29 25-29 17 0 25 12 26 29-10-8-20-11-51 0z" fill="#2d1b21" />
    <circle cx="51" cy="49" r="2.5" fill="#332126" />
    <circle cx="69" cy="49" r="2.5" fill="#332126" />
    <path d="M51 60c5 4 13 4 18 0" fill="none" stroke="#9a5c4f" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M24 108c3-26 17-37 36-37s33 11 36 37" fill="#5c2bb4" />
  </svg>
);

const GirlAvatar = () => (
  <svg viewBox="0 0 120 120" role="img" aria-label="Girl avatar">
    <circle cx="60" cy="60" r="58" fill="#ec4899" />
    <circle cx="60" cy="48" r="25" fill="#f5d0b5" />
    <path d="M32 48c0-26 11-37 28-37 19 0 30 13 30 38-7-10-16-15-29-15-12 0-21 5-29 14z" fill="#5a3029" />
    <path d="M34 45c-5 17 1 32 11 38l4-17-15-21zm52 0c5 17-1 32-11 38l-4-17 15-21z" fill="#5a3029" />
    <circle cx="51" cy="49" r="2.5" fill="#332126" />
    <circle cx="69" cy="49" r="2.5" fill="#332126" />
    <path d="M51 60c5 5 13 5 18 0" fill="none" stroke="#a95f62" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M24 108c3-26 17-37 36-37s33 11 36 37" fill="#c83283" />
  </svg>
);

const Profile = () => {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [profileImage, setProfileImage] = useState("");
  const [avatarType, setAvatarType] = useState("person");
  const [activeSection, setActiveSection] = useState("personal");
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");
  const [isSaving, setIsSaving] = useState(false);
  const [isEditingPersonalInfo, setIsEditingPersonalInfo] = useState(false);

  const [theme, setTheme] = useState(() => {
    const savedTheme = localStorage.getItem("theme");
    return savedTheme === "light" ||
      savedTheme === "blue" ||
      savedTheme === "orange" ||
      savedTheme === "pink" ||
      savedTheme === "green"
      ? savedTheme
      : "dark";
  });

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    location: "",
    bio: "",
  });

  // LOAD USER DETAILS
  useEffect(() => {
    const storedUser = localStorage.getItem("user");

    if (storedUser) {
      try {
        const parsedUser = JSON.parse(storedUser);

        setUser(parsedUser);

        setFormData({
          name: parsedUser.name || parsedUser.username || "",
          email: parsedUser.email || "",
          phone: parsedUser.phone || "",
          location: parsedUser.location || "",
          bio: parsedUser.bio || "",
        });

        setProfileImage(
          parsedUser.profileImage || parsedUser.image || ""
        );
        setAvatarType(
          parsedUser.avatarType === "boy" || parsedUser.avatarType === "girl"
            ? parsedUser.avatarType
            : "person"
        );
      } catch (error) {
        console.error("Failed to read user data:", error);
      }
    }
  }, []);

  // SAVE THEME
  useEffect(() => {
    localStorage.setItem("theme", theme);
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  // HANDLE INPUTS
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // PROFILE IMAGE UPLOAD
  const handleImageChange = (e) => {
    const file = e.target.files[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please select an image file.");
      return;
    }

    const reader = new FileReader();

    reader.onloadend = () => {
      setProfileImage(reader.result);
      setAvatarType("person");
    };

    reader.readAsDataURL(file);
  };

  // REMOVE PROFILE IMAGE
  const handleRemoveImage = () => {
    setProfileImage("");
    setAvatarType("person");

    const updatedUser = {
      ...user,
      profileImage: "",
      image: "",
      avatarType: "person",
    };

    saveUserToStorage(updatedUser);
    setUser(updatedUser);

    setMessage("Profile image removed successfully!");

    setTimeout(() => {
      setMessage("");
    }, 3000);
  };

  const handleAvatarSelect = (type) => {
    setAvatarType(type);
    setProfileImage("");

    const updatedUser = {
      ...user,
      profileImage: "",
      image: "",
      avatarType: type,
    };

    saveUserToStorage(updatedUser);
    setUser(updatedUser);
  };

  // GET USER INITIALS
  const getInitials = () => {
    if (!formData.name.trim()) return "U";

    return formData.name
      .trim()
      .split(/\s+/)
      .map((word) => word.charAt(0))
      .join("")
      .substring(0, 2)
      .toUpperCase();
  };

  // SAVE PROFILE
  const handleSave = async () => {
    const userId = user?._id || user?.id;
    const token = localStorage.getItem("token");

    if (!userId || !token) {
      setMessageType("error");
      setMessage("Unable to save profile. Please sign in again.");
      return;
    }

    const updatedUser = {
      ...user,
      name: formData.name.trim(),
      email: formData.email.trim(),
      phone: formData.phone.trim(),
      location: formData.location.trim(),
      bio: formData.bio.trim(),
      profileImage,
      avatarType,
    };

    setIsSaving(true);
    setMessage("");

    try {
      const response = await axios.put(
        `${PROFILE_API_URL}/profile/update/${encodeURIComponent(userId)}`,
        {
          name: updatedUser.name,
          email: updatedUser.email,
          phone: updatedUser.phone,
          location: updatedUser.location,
          bio: updatedUser.bio,
          profileImage: updatedUser.profileImage,
          avatarType: updatedUser.avatarType,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.data?.success === false) {
        throw new Error(response.data.message || "Profile update failed.");
      }

      const savedUser = response.data?.user
        ? { ...updatedUser, ...response.data.user }
        : updatedUser;

      saveUserToStorage(savedUser);
      setUser(savedUser);
      setIsEditingPersonalInfo(false);
      setMessageType("success");
      setMessage("Profile updated successfully!");

      setTimeout(() => {
        setMessage("");
      }, 3000);
    } catch (error) {
      console.error("Profile update failed:", error);
      setMessageType("error");
      setMessage(
        error.response?.data?.message ||
          error.message ||
          "Failed to update profile. Please try again."
      );
    } finally {
      setIsSaving(false);
    }
  };

  // SIGN OUT
  const handleLogout = () => {
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    sessionStorage.clear();
    navigate("/login", { replace: true });
  };

  return (
    <div className={`profile-page ${theme}-theme`}>
      <div className="profile-bg-glow profile-glow-one"></div>
      <div className="profile-bg-glow profile-glow-two"></div>
      <div className="profile-bg-grid"></div>

      {/* PAGE HEADER */}
      <header className="profile-header">
        <div>
          <span className="profile-eyebrow">
            <span className="eyebrow-star">✦</span> EVENTORA ACCOUNT
          </span>

          <h1>
            My <span>Profile</span>
          </h1>

          <p>Manage your personal information and account preferences.</p>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="profile-layout">

        {/* LEFT PROFILE CARD */}
        <aside className="profile-sidebar">
          <div className="profile-card">

            <div className="profile-card-top">
              <span className="profile-member-tag">
                ✦ EVENTORA MEMBER
              </span>
              <span className="profile-online-dot"></span>
            </div>

            <div className="profile-avatar-area">
              <div className="profile-avatar">
                {avatarType === "boy" ? (
                  <BoyAvatar />
                ) : avatarType === "girl" ? (
                  <GirlAvatar />
                ) : profileImage ? (
                  <img src={profileImage} alt="Profile" />
                ) : (
                  <span>{getInitials()}</span>
                )}
              </div>

              <label
                htmlFor="profile-image-upload"
                className="profile-camera-button"
                title="Change profile picture"
              >
                📷
              </label>

              {(profileImage || avatarType !== "person") && (
                <button
                  type="button"
                  className="profile-remove-image-button"
                  onClick={handleRemoveImage}
                  title="Remove profile picture"
                  aria-label="Remove profile picture"
                >
                  ✕
                </button>
              )}

              <input
                id="profile-image-upload"
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                hidden
              />
            </div>

            <div className="profile-avatar-options" aria-label="Profile image options">
              <button
                type="button"
                className={avatarType === "boy" ? "profile-avatar-option active" : "profile-avatar-option"}
                onClick={() => handleAvatarSelect("boy")}
                title="Use boy avatar"
              >
                <BoyAvatar />
                <span>Boy</span>
              </button>
              <button
                type="button"
                className={avatarType === "girl" ? "profile-avatar-option active" : "profile-avatar-option"}
                onClick={() => handleAvatarSelect("girl")}
                title="Use girl avatar"
              >
                <GirlAvatar />
                <span>Girl</span>
              </button>
              <label
                htmlFor="profile-image-upload-option"
                className={avatarType === "person" && profileImage ? "profile-avatar-option active" : "profile-avatar-option"}
                title="Use your person image"
              >
                {profileImage ? (
                  <img src={profileImage} alt="Person" />
                ) : (
                  <span className="profile-person-option">👤</span>
                )}
                <span>Person</span>
              </label>
              <input
                id="profile-image-upload-option"
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                hidden
              />
            </div>

            <h2>{formData.name || "Eventora User"}</h2>

            <p className="profile-user-email">
              {formData.email || "Add your email address"}
            </p>

            <div className="profile-status">
              <span></span> Active Account
            </div>

            <div className="profile-sidebar-divider"></div>

            <div className="profile-mini-info">
              <div>
                <span className="mini-info-icon">🎟️</span>
                <span>Event Enthusiast</span>
              </div>

              <div>
                <span className="mini-info-icon">✦</span>
                <span>Member of Eventora</span>
              </div>
            </div>

            <button
              className="profile-logout-button"
              onClick={handleLogout}
            >
              <span>↪</span> Sign Out
            </button>
          </div>

          <div className="profile-help-card">
            <span className="help-icon">✦</span>
            <h3>Make Every Moment Special</h3>
            <p>Discover events, create memories and enjoy experiences with Eventora.</p>
            <button onClick={() => navigate("/events")}>
              Explore Events →
            </button>
          </div>
        </aside>

        {/* RIGHT CONTENT */}
        <section className="profile-content">

          {/* NAVIGATION TABS */}
          <div className="profile-menu">
            <button
              className={activeSection === "personal" ? "profile-menu-item active" : "profile-menu-item"}
              onClick={() => setActiveSection("personal")}
            >
              <span className="profile-menu-icon">♙</span>
              <span>Personal Info</span>
            </button>

            <button
              className="profile-menu-item"
              onClick={() => navigate("/mybookings")}
            >
              <span className="profile-menu-icon">🎟</span>
              <span>My Bookings</span>
            </button>

            <button
              className={activeSection === "theme" ? "profile-menu-item active" : "profile-menu-item"}
              onClick={() => setActiveSection("theme")}
            >
              <span className="profile-menu-icon">◐</span>
              <span>Appearance</span>
            </button>

            <button
              className={activeSection === "account" ? "profile-menu-item active" : "profile-menu-item"}
              onClick={() => setActiveSection("account")}
            >
              <span className="profile-menu-icon">⚙</span>
              <span>Settings</span>
            </button>
          </div>

          {/* PERSONAL INFORMATION */}
          {activeSection === "personal" && (
            <div className="profile-section-card">
              <div className="profile-section-heading">
                <div>
                  <span className="profile-section-label">YOUR DETAILS</span>
                  <h2>Personal Information</h2>
                  <p>Keep your profile information up to date.</p>
                  {!isEditingPersonalInfo && message && (
                    <span className={`profile-${messageType}-message`}>
                      {messageType === "success" ? "✓" : "!"} {message}
                    </span>
                  )}
                </div>

                {!isEditingPersonalInfo && (
                  <button
                    type="button"
                    className="profile-edit-button"
                    onClick={() => setIsEditingPersonalInfo(true)}
                  >
                    <span>✎</span> Edit
                  </button>
                )}
              </div>

              <div className="profile-form">
                <div className="profile-form-group">
                  <label>Full Name</label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Enter your full name"
                    disabled={!isEditingPersonalInfo}
                  />
                </div>

                <div className="profile-form-group">
                  <label>Email Address</label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="Enter your email"
                    disabled={!isEditingPersonalInfo}
                  />
                </div>

                <div className="profile-form-group">
                  <label>Phone Number</label>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="Enter your phone number"
                    disabled={!isEditingPersonalInfo}
                  />
                </div>

                <div className="profile-form-group">
                  <label>Location</label>
                  <input
                    type="text"
                    name="location"
                    value={formData.location}
                    onChange={handleChange}
                    placeholder="Enter your location"
                    disabled={!isEditingPersonalInfo}
                  />
                </div>

                <div className="profile-form-group profile-full-width">
                  <label>About Me</label>
                  <textarea
                    name="bio"
                    value={formData.bio}
                    onChange={handleChange}
                    placeholder="Tell us something about yourself..."
                    rows="4"
                    disabled={!isEditingPersonalInfo}
                  />
                </div>
              </div>

              {isEditingPersonalInfo && (
                <div className="profile-save-area">
                  {message && (
                    <span className={`profile-${messageType}-message`}>
                      {messageType === "success" ? "✓" : "!"} {message}
                    </span>
                  )}

                  <button
                    className="profile-save-button"
                    onClick={handleSave}
                    disabled={isSaving}
                  >
                    {isSaving ? "Saving..." : "Save Changes"} <span>→</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* APPEARANCE */}
          {activeSection === "theme" && (
            <div className="profile-section-card">
              <div className="profile-section-heading">
                <div>
                  <span className="profile-section-label">PERSONALIZE</span>
                  <h2>Appearance</h2>
                  <p>Choose your preferred Eventora experience.</p>
                </div>

                <div className="profile-heading-icon">◐</div>
              </div>

              <div className="profile-theme-options">
                <button
                  className={theme === "dark" ? "profile-theme-option selected" : "profile-theme-option"}
                  onClick={() => setTheme("dark")}
                >
                  <div className="profile-theme-preview dark-preview">
                    <span>🌙</span>
                    <div></div>
                    <div></div>
                  </div>

                  <div className="profile-theme-description">
                    <h3>Dark Mode</h3>
                    <p>Elegant dark interface with violet accents.</p>
                  </div>

                  {theme === "dark" && (
                    <span className="profile-theme-check">✓</span>
                  )}
                </button>

                <button
                  className={theme === "light" ? "profile-theme-option selected" : "profile-theme-option"}
                  onClick={() => setTheme("light")}
                >
                  <div className="profile-theme-preview light-preview">
                    <span>☀️</span>
                    <div></div>
                    <div></div>
                  </div>

                  <div className="profile-theme-description">
                    <h3>Light Mode</h3>
                    <p>A clean and bright browsing experience.</p>
                  </div>

                  {theme === "light" && (
                    <span className="profile-theme-check">✓</span>
                  )}
                </button>

                <button
                  className={theme === "blue" ? "profile-theme-option selected" : "profile-theme-option"}
                  onClick={() => setTheme("blue")}
                >
                  <div className="profile-theme-preview blue-preview">
                    <span>🌊</span>
                    <div></div>
                    <div></div>
                  </div>

                  <div className="profile-theme-description">
                    <h3>Blue Mode</h3>
                    <p>A cool blue interface with ocean-inspired accents.</p>
                  </div>

                  {theme === "blue" && (
                    <span className="profile-theme-check">✓</span>
                  )}
                </button>

                <button
                  className={theme === "orange" ? "profile-theme-option selected" : "profile-theme-option"}
                  onClick={() => setTheme("orange")}
                >
                  <div className="profile-theme-preview orange-preview">
                    <span>🔥</span>
                    <div></div>
                    <div></div>
                  </div>

                  <div className="profile-theme-description">
                    <h3>Orange Mode</h3>
                    <p>A warm orange interface with sunset-inspired accents.</p>
                  </div>

                  {theme === "orange" && (
                    <span className="profile-theme-check">✓</span>
                  )}
                </button>

                <button
                  className={theme === "pink" ? "profile-theme-option selected" : "profile-theme-option"}
                  onClick={() => setTheme("pink")}
                >
                  <div className="profile-theme-preview pink-preview">
                    <span>🌸</span>
                    <div></div>
                    <div></div>
                  </div>

                  <div className="profile-theme-description">
                    <h3>Pink Mode</h3>
                    <p>A soft rose interface with vibrant pink accents.</p>
                  </div>

                  {theme === "pink" && (
                    <span className="profile-theme-check">✓</span>
                  )}
                </button>

                <button
                  className={theme === "green" ? "profile-theme-option selected" : "profile-theme-option"}
                  onClick={() => setTheme("green")}
                >
                  <div className="profile-theme-preview green-preview">
                    <span>🌿</span>
                    <div></div>
                    <div></div>
                  </div>

                  <div className="profile-theme-description">
                    <h3>Green Mode</h3>
                    <p>A calm green interface with fresh nature-inspired accents.</p>
                  </div>

                  {theme === "green" && (
                    <span className="profile-theme-check">✓</span>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* ACCOUNT SETTINGS */}
          {activeSection === "account" && (
            <div className="profile-section-card">
              <div className="profile-section-heading">
                <div>
                  <span className="profile-section-label">ACCOUNT CONTROL</span>
                  <h2>Account Settings</h2>
                  <p>Manage your Eventora account.</p>
                </div>

                <div className="profile-heading-icon">⚙</div>
              </div>

              <div className="profile-settings-list">
                <div className="profile-setting-row">
                  <div className="profile-setting-icon">✓</div>
                  <div className="profile-setting-info">
                    <h3>Account Status</h3>
                    <p>Your account is currently active.</p>
                  </div>
                  <span className="profile-active-badge">Active</span>
                </div>

                <div className="profile-setting-row">
                  <div className="profile-setting-icon">🎟</div>
                  <div className="profile-setting-info">
                    <h3>My Bookings</h3>
                    <p>View and manage your event bookings.</p>
                  </div>
                  <button
                    className="profile-small-button"
                    onClick={() => navigate("/mybookings")}
                  >
                    View →
                  </button>
                </div>

                <div className="profile-setting-row">
                  <div className="profile-setting-icon">↪</div>
                  <div className="profile-setting-info">
                    <h3>Sign Out</h3>
                    <p>Sign out from your Eventora account.</p>
                  </div>
                  <button
                    className="profile-danger-button"
                    onClick={handleLogout}
                  >
                    Sign Out
                  </button>
                </div>
              </div>
            </div>
          )}

        </section>
      </main>
    </div>
  );
};

export default Profile;
