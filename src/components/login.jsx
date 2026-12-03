
import "../styles/login.css";

import { GoogleLogin } from "@react-oauth/google";
import { FaEye, FaEyeSlash } from "react-icons/fa";

import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";

import axios from "axios";

function Login() {
  console.log(
  "GOOGLE CLIENT ID:",
  import.meta.env.VITE_GOOGLE_CLIENT_ID
);
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLaunching, setIsLaunching] = useState(false);

  const [showPassword, setShowPassword] = useState(false);

  const [errors, setErrors] = useState({
    email: "",
    password: "",
  });

  // =====================================================
  // LOGIN PAGE / BROWSER BACK PROTECTION
  // =====================================================

  useEffect(() => {
    const token = localStorage.getItem("token");
    const user = localStorage.getItem("user");

    if (token && user) {
      navigate("/home", {
        replace: true,
      });

      return;
    }

    window.history.replaceState(null, "", "/login");

    const handlePopState = () => {
      const currentToken = localStorage.getItem("token");
      const currentUser = localStorage.getItem("user");

      if (!currentToken || !currentUser) {
        window.history.replaceState(null, "", "/login");

        navigate("/login", {
          replace: true,
        });
      }
    };

    window.addEventListener("popstate", handlePopState);

    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, [navigate]);

  const navigateHomeWithRocket = () => {
    setIsLaunching(true);
    const delay = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? 0
      : 1150;

    window.setTimeout(() => {
      navigate("/home", { replace: true });
    }, delay);
  };

  // =====================================================
  // NORMAL EMAIL / PASSWORD LOGIN
  // =====================================================

  const handleLogin = async (e) => {
    e.preventDefault();

    if (isLaunching) return;

    let newErrors = {
      email: "",
      password: "",
    };

    let hasError = false;

    // EMAIL VALIDATION

    if (!email.trim()) {
      newErrors.email = "Email is required";
      hasError = true;
    } else if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
      newErrors.email = "Enter a valid email";
      hasError = true;
    }

    // PASSWORD VALIDATION

    if (!password) {
      newErrors.password = "Password is required";
      hasError = true;
    } else if (password.length < 6) {
      newErrors.password =
        "Password must be at least 6 characters";
      hasError = true;
    }

    setErrors(newErrors);

    if (hasError) {
      return;
    }

    // BACKEND LOGIN

    try {
      const response = await axios.post(
        "https://event-userbackend.vercel.app/login/loginuser",
        {
          email: email.trim(),
          password: password,
        }
      );

      console.log("Login Response:", response.data);

      if (response.data.success) {
        setErrors({
          email: "",
          password: "",
        });

        if (!response.data.token) {
          setErrors({
            email:
              "Login successful but authentication token was not received.",
            password: "",
          });

          return;
        }

        localStorage.removeItem("token");
        localStorage.removeItem("user");

        localStorage.setItem(
          "token",
          response.data.token
        );

        localStorage.setItem(
          "user",
          JSON.stringify(response.data.user)
        );

        console.log("Logged-in User:", response.data.user);

        navigateHomeWithRocket();
      } else {
        const message =
          response.data.message || "Login failed";

        if (message.toLowerCase().includes("password")) {
          setErrors({
            email: "",
            password: message,
          });
        } else {
          setErrors({
            email: message,
            password: "",
          });
        }
      }
    } catch (error) {
      console.log("Login Error:", error);

      if (error.response) {
        const message =
          error.response.data.message || "Login failed";

        setErrors({
          email: message,
          password: "",
        });
      } else {
        setErrors({
          email: "Unable to connect to server",
          password: "",
        });
      }
    }
  };

  // =====================================================
  // GOOGLE LOGIN
  // =====================================================

  const handleGoogleLogin = async (credentialResponse) => {
    try {
      const credential = credentialResponse.credential;

      if (!credential) {
        alert("Google verification failed. Please try again.");
        return;
      }

      const response = await axios.post(
        "https://event-userbackend.vercel.app/auth/google",
        {
          credential: credential,
        }
      );

      console.log("Google Login Response:", response.data);

      if (response.data.success && response.data.token) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");

        localStorage.setItem(
          "token",
          response.data.token
        );

        localStorage.setItem(
          "user",
          JSON.stringify(response.data.user)
        );

        navigateHomeWithRocket();
      } else {
        alert(
          response.data.message || "Google Login Failed"
        );
      }
    } catch (error) {
      console.error("Google Login Error:", error);

      alert(
        error.response?.data?.message ||
        "Unable to connect to Google Login server"
      );
    }
  };

  // =====================================================
  // UI
  // =====================================================

  return (
    <div className="login-container">

      {/* BACKGROUND GEOMETRIC SHAPES */}

      <div className="background-shapes">

        <div className="shape shape-one"></div>
        <div className="shape shape-two"></div>
        <div className="shape shape-three"></div>
        <div className="shape shape-four"></div>
        <div className="shape shape-five"></div>
        <div className="shape shape-six"></div>
        <div className="shape shape-seven"></div>

        <div className="glow glow-one"></div>
        <div className="glow glow-two"></div>
        <div className="glow glow-three"></div>

        <div className="star star-one">✦</div>
        <div className="star star-two">✦</div>
        <div className="star star-three">✦</div>

      </div>

      {/* LOGIN CARD */}

      <div className="sign-in">

        {/* HEADING */}

        <div className="detail1">

          <h2 className="h2one">
            Welcome
          </h2>

          <h4 className="h4one">
            Sign In
          </h4>

        </div>

        {/* LOGIN FORM */}

        <form onSubmit={handleLogin}>

          {/* EMAIL */}

          <div className="input-row">

            <input
              type="email"
              placeholder="Enter Email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);

                setErrors((previous) => ({
                  ...previous,
                  email: "",
                }));
              }}
            />

            {errors.email && (
              <span className="input-error">
                {errors.email}
              </span>
            )}

          </div>

          {/* PASSWORD */}

          <div className="input-row">

            <div className="password-container">

              <input
                type={showPassword ? "text" : "password"}
                placeholder="Enter Password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);

                  setErrors((previous) => ({
                    ...previous,
                    password: "",
                  }));
                }}
              />

              {/* EYE BUTTON */}

              <button
                type="button"
                className="password-eye"
                onClick={() =>
                  setShowPassword(!showPassword)
                }
                aria-label={
                  showPassword
                    ? "Hide password"
                    : "Show password"
                }
              >

                {showPassword ? (
                  <FaEyeSlash />
                ) : (
                  <FaEye />
                )}

              </button>

            </div>

            {errors.password && (
              <span className="input-error">
                {errors.password}
              </span>
            )}

          </div>

          {/* LOGIN BUTTON */}

          <button
            type="submit"
            id="btn1"
            disabled={isLaunching}
          >
            {isLaunching ? "Launching..." : "Login"}
          </button>

        </form>

        {/* GOOGLE LOGIN */}

        <p className="para1">
          ------ or continue with ------
        </p>

        <div className="google-login-container">
          <GoogleLogin
            onSuccess={handleGoogleLogin}
            onError={() => {
              alert("Google Login Failed. Please try again.");
            }}
            theme="outline"
            size="medium"
            text="signin_with"
            shape="pill"
            width="300"
          />
        </div>

        {/* SIGN UP */}

        <p className="signup-text">

          Don't have an account?{" "}

          <button
            type="button"
            id="btn2"
            onClick={() => navigate("/signup")}
          >
            Sign-Up
          </button>

        </p>

      </div>

      {isLaunching && (
        <div className="login-launch-overlay" role="status" aria-live="polite">
          <div className="login-rocket-flight" aria-hidden="true">
            <span className="login-rocket-trail"></span>
            <span className="login-rocket">🚀</span>
          </div>
        </div>
      )}

    </div>
  );
}

export default Login;
