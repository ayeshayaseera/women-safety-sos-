import { NavLink, Route, Routes, useLocation } from "react-router-dom";
import { useAuth } from "./AuthContext.jsx";
import ProtectedRoute from "./ProtectedRoute.jsx";
import Home from "./pages/Home.jsx";
import Login from "./pages/Login.jsx";
import SOS from "./pages/SOS.jsx";
import Contacts from "./pages/Contacts.jsx";
import Helplines from "./pages/Helplines.jsx";
import Tips from "./pages/Tips.jsx";
import Report from "./pages/Report.jsx";
import FakeCall from "./pages/FakeCall.jsx";
import Journey from "./pages/Journey.jsx";
import Track from "./pages/Track.jsx";

const links = [
  ["/", "Home"],
  ["/sos", "SOS"],
  ["/contacts", "Contacts"],
  ["/journey", "Safe Journey"],
  ["/helplines", "Helplines"],
  ["/tips", "Tips"],
  ["/report", "Report"],
  ["/fake-call", "Fake Call"],
];

export default function App() {
  const { user, logout } = useAuth();
  const isHome = useLocation().pathname === "/";

  return (
    <div className="app">
      <header className="header">
        <div className="header-top">
          <h1 className="logo">SafeHer<span>.</span></h1>
          {user ? (
            <div className="row">
              <span className="who">Hi, {user.name.split(" ")[0]}</span>
              <button className="small light" onClick={logout}>Log out</button>
            </div>
          ) : (
            <NavLink to="/login" className="login-link">Log in</NavLink>
          )}
        </div>
        <nav className="nav">
          {links.map(([to, label]) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              className={({ isActive }) => (isActive ? "active" : "")}
            >
              {label}
            </NavLink>
          ))}
        </nav>
      </header>

      <main className={isHome ? "main wide" : "main"}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/sos" element={<ProtectedRoute><SOS /></ProtectedRoute>} />
          <Route path="/contacts" element={<ProtectedRoute><Contacts /></ProtectedRoute>} />
          <Route path="/report" element={<ProtectedRoute><Report /></ProtectedRoute>} />
          <Route path="/journey" element={<ProtectedRoute><Journey /></ProtectedRoute>} />
          <Route path="/track/:token" element={<Track />} />
          <Route path="/helplines" element={<Helplines />} />
          <Route path="/tips" element={<Tips />} />
          <Route path="/fake-call" element={<FakeCall />} />
          <Route path="*" element={<p>Page not found.</p>} />
        </Routes>
      </main>

      <footer className="footer">
        In immediate danger? Call <a href="tel:112">112</a> now.
      </footer>
    </div>
  );
}
