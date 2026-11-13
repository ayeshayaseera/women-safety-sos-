import { Link } from "react-router-dom";
import { useAuth } from "../AuthContext.jsx";

const features = [
  ["/sos", "🚨", "Emergency SOS", "Send an emergency alert with your live location to your trusted contacts."],
  ["/sos", "📍", "Live Location", "Contacts watch your position move on a live map through a private link."],
  ["/contacts", "📞", "Call & Share", "Call a trusted contact and your live location is sent to them automatically."],
  ["/journey", "🧭", "Safe Journey", "Set your arrival time. Miss the check-in and your contacts are alerted automatically."],
  ["/sos", "🔔", "Loud Siren", "Sound a loud alarm to draw attention and scare off danger."],
  ["/helplines", "☎️", "Helplines", "Call 112, 181, 1091 and other official helplines instantly."],
  ["/fake-call", "📱", "Fake Call", "Get out of an uncomfortable situation with a realistic incoming call."],
  ["/report", "📝", "Report Incident", "Keep a private record of anything that happened to you."],
  ["/tips", "💡", "Safety Tips", "Practical advice for the road, at home and online."],
];

export default function Home() {
  const { user } = useAuth();

  return (
    <>
      <section className="landing-hero">
        <div className="content">
          <p className="tagline">YOUR SAFETY, OUR PRIORITY</p>
          <h1>
            Your Safety.
            <br />
            <span>Your Strength.</span>
          </h1>
          <p className="description">
            A smart safety platform designed to help women stay connected, protected and confident.
          </p>
          <div className="hero-buttons">
            <Link to={user ? "/sos" : "/login"} className="primary-btn">
              {user ? "Open SOS" : "Get Started"}
            </Link>
            <a href="#features" className="secondary-btn">Learn More</a>
          </div>
        </div>

        <div className="hero-card">
          <div className="big-icon">🛡️</div>
          <h3>Your Safety Matters</h3>
          <p>Stay alert. Stay connected. Stay safe.</p>
          <Link to={user ? "/sos" : "/login"} className="sos-big small-sos">SOS</Link>
        </div>
      </section>

      <section className="section white" id="features">
        <h2>Our Safety Features</h2>
        <p className="lead">Smart tools to support your safety. Tap any card to open it.</p>
        <div className="feature-grid">
          {features.map(([to, emoji, title, text]) => (
            <Link key={title} to={to} className="feature-card">
              <span className="emoji">{emoji}</span>
              <h3>{title}</h3>
              <p>{text}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="section" id="about">
        <h2>About SafeHer</h2>
        <p className="lead">
          SafeHer is a women safety platform that provides emergency alert and location-sharing
          features to help users connect with trusted contacts. Your contacts, reports and SOS
          history are stored in your own account and are visible only to you.
        </p>
      </section>
    </>
  );
}
