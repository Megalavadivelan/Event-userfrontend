import { useEffect, useRef, useState } from "react";
import { Routes, Route, useLocation } from "react-router-dom";

import MainLayout from "./components/MainLayout.jsx";
import PageTransition from "./components/PageTransition.jsx";
import EventoraAIChatbot from "./components/EventoraAIChatbot.jsx";

import Login from "./components/login.jsx";
import Signup from "./components/SignUp.jsx";
import AdminLogin from "./components/AdminLogin.jsx";

import UserDashboard from "./components/UserDashboard.jsx";
import Home from "./components/Home.jsx";
import SignOut from "./components/SignOut.jsx";
import OrganizeEvent from "./components/OrganizeEvents.jsx";
import MyOrganizedEvents from "./components/MyOrganizedEvents.jsx";
import Profile from "./components/Profile.jsx";
import Events from "./components/Events.jsx";
import EventDetails from "./components/EventDetails.jsx";
import BookTickets from "./components/BookTickets.jsx";
import MyBookings from "./components/MyBookings.jsx";
import Contact from "./components/Contact.jsx";
import About from "./components/About.jsx";

import ProtectedRoute from "./components/ProtectedRoute.jsx";

const ROUTE_TRANSITIONS = {
  "/": ["/home"],
  "/login": ["/home"],
  "/home": [
    "/about",
    "/contact",
    "/profile",
    "/organizereq",
    "/events",
    "/mybookings",
  ],
  "/about": [
    "/home",
    "/contact",
    "/profile",
    "/organizereq",
    "/events",
    "/mybookings",
  ],
  "/contact": [
    "/about",
    "/home",
    "/profile",
    "/organizereq",
    "/events",
    "/mybookings",
  ],
  "/organizereq": [
    "/about",
    "/contact",
    "/home",
    "/events",
    "/mybookings",
  ],
  "/events": [
    "/about",
    "/contact",
    "/home",
    "/organizereq",
    "/mybookings",
  ],
  "/mybookings": [
    "/about",
    "/contact",
    "/home",
    "/organizereq",
    "/events",
  ],
};

function App() {
  const location = useLocation();
  const previousPath = useRef(location.pathname);
  const [showTransition, setShowTransition] = useState(false);
  const isAuthenticated = Boolean(
    localStorage.getItem("token") && localStorage.getItem("user")
  );
  const isAuthenticationPage = ["/", "/login", "/signup", "/adminlogin"].includes(
    location.pathname
  );

  useEffect(() => {
    if (previousPath.current === location.pathname) {
      return undefined;
    }

    const previousPathname = previousPath.current;
    previousPath.current = location.pathname;

    const isAllowedTransition =
      ROUTE_TRANSITIONS[previousPathname]?.includes(location.pathname);

    if (
      !isAllowedTransition ||
      (location.state?.loginRocketPlayed &&
        (previousPathname === "/" ||
          previousPathname === "/login")) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setShowTransition(false);
      return undefined;
    }

    setShowTransition(true);

    const timeoutId = window.setTimeout(() => {
      setShowTransition(false);
    }, 3100);

    return () => window.clearTimeout(timeoutId);
  }, [location.pathname, location.state]);

  return (
    <>
      <Routes>

      {/* =========================================
          WITHOUT NAVBAR
      ========================================= */}

      <Route
        path="/"
        element={<Login />}
      />

      <Route
        path="/login"
        element={<Login />}
      />

      <Route
        path="/signup"
        element={<Signup />}
      />

      <Route
        path="/adminlogin"
        element={<AdminLogin />}
      />


      {/* =========================================
          PROTECTED USER ROUTES
      ========================================= */}

      <Route element={<ProtectedRoute />}>

        <Route element={<MainLayout />}>

          <Route
            path="/home"
            element={<Home />}
          />

          <Route
            path="/user-dashboard"
            element={<UserDashboard />}
          />

          <Route
            path="/profile"
            element={<Profile />}
          />

          <Route
            path="/organizereq"
            element={<OrganizeEvent />}
          />

          <Route
            path="/organized-events"
            element={<MyOrganizedEvents />}
          />

          <Route
            path="/events"
            element={<Events />}
          />

          <Route
            path="/eventdetails/:id"
            element={<EventDetails />}
          />

          <Route
            path="/booktickets"
            element={<BookTickets />}
          />

          <Route
            path="/mybookings"
            element={<MyBookings />}
          />

          <Route
            path="/contact"
            element={<Contact />}
          />

          <Route
            path="/about"
            element={<About />}
          />

          <Route
            path="/signout"
            element={<SignOut />}
          />

        </Route>
      </Route>
      </Routes>

      {showTransition && (
        <PageTransition key={location.pathname} />
      )}
      {isAuthenticated && !isAuthenticationPage && <EventoraAIChatbot />}
    </>
  );
}

export default App;