
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import ExplorePage from './pages/ExplorePage'
import HubDetailsPage from './pages/HubDetailsPage'
import BookingsPage from './pages/BookingsPage'
import SavedHubsPage from './pages/SavedHubsPage'
import CalculatorPage from './pages/CalculatorPage'
import BatteryLoansPage from './pages/BatteryLoansPage'
import OperatorDashboard from './pages/OperatorDashboard'
import './App.css'

function ProtectedRoute({
  children,
  allowedRoles,
}: {
  children: React.ReactNode
  allowedRoles: string[]
}) {
  const { user, token, loading } = useAuth()

  if (loading) {
    return <div className="page-loading">Loading...</div>
  }

  if (!token || !user) {
    return <Navigate to="/login" replace />
  }

  if (!allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />
  }

  return <>{children}</>
}

function HomePage() {
  const { user } = useAuth()

  return (
    <main className="app">
      <header className="navbar">
        <a href="/" className="brand">
          <span className="brand-mark">J</span>
          <span>JuaConnect</span>
        </a>

        <nav className="nav-links">
          <a href="/explore">Explore Hubs</a>
          <a href="/calculator">Tariff Calculator</a>
          <a href="/battery-loans">Battery Loans</a>
          <a href="#how-it-works">How It Works</a>
          <a href="#about">About Us</a>
          {['ADMIN', 'OPERATOR'].includes(user?.role ?? '') && (
  <>
    <a href="/operator">Operator Dashboard</a>
    <a href="/operator?tab=calendar">Weekly Capacity & Booking Calendar</a>
  </>
)}
        </nav>

        <div className="nav-actions">
          <a href="/login" className="login-link">Log in</a>
          <a href="/register" className="nav-cta">Get Started</a>
        </div>
      </header>

      <section className="hero-section">
        <div className="hero-content">
          <span className="eyebrow">CLEAN ENERGY, WITHIN REACH.</span>
          <h1>
            Power your day,
            <span> the smarter way.</span>
          </h1>
          <p>
            Discover nearby solar hubs, book equipment and access
            affordable clean energy whenever you need it.
          </p>
          <div className="hero-actions">
            <a href="/explore" className="primary-button">
              Explore Energy Hubs <span>→</span>
            </a>
            <a href="#how-it-works" className="secondary-button">
              How it works
            </a>
          </div>
          <div className="hero-note">
            <span className="note-dot"></span>
            Find reliable energy access around you.
          </div>
        </div>

        <div className="hero-visual">
          <div className="visual-decoration decoration-one"></div>
          <div className="visual-decoration decoration-two"></div>
          <div className="visual-card">
            <div className="visual-card-top">
              <span className="visual-label">ENERGY ACCESS</span>
              <span className="availability">
                <span></span> Available
              </span>
            </div>
            <div className="solar-illustration">
              <div className="sun"></div>
              <div className="solar-panel">
                <div className="panel-grid"></div>
              </div>
              <div className="panel-stand"></div>
              <div className="ground-line"></div>
            </div>
            <div className="visual-card-bottom">
              <div>
                <strong>Power your possibilities.</strong>
                <span>One connection at a time.</span>
              </div>
              <span className="energy-symbol">J</span>
            </div>
          </div>
          <div className="floating-label">
            <span className="floating-icon">01</span>
            <div>
              <strong>Discover</strong>
              <span>Find a hub near you</span>
            </div>
          </div>
        </div>
      </section>

      <section className="search-section" id="explore">
        <div className="search-heading">
          <span className="eyebrow">GET CONNECTED</span>
          <h2>Find a hub near you.</h2>
          <p>Explore clean energy access and services in your area.</p>
        </div>
        <div className="search-panel">
          <div className="search-field">
            <label htmlFor="location">Your location</label>
            <input
              id="location"
              type="text"
              placeholder="Enter a town, area or county"
            />
          </div>
          <div className="search-field">
            <label htmlFor="service">What do you need?</label>
            <select id="service" defaultValue="">
              <option value="" disabled>Select a service</option>
              <option value="workstation">Solar workstation</option>
              <option value="cold-storage">Cold storage</option>
              <option value="battery">Battery services</option>
            </select>
          </div>
          <a href="/explore" className="search-button">
            Find Energy Hubs <span>→</span>
          </a>
        </div>
      </section>

      

<section className="about-section" id="about">
  <div className="about-content">
    <span className="eyebrow">ABOUT JUACONNECT</span>
    <h2>Bringing reliable clean energy closer to everyone.</h2>
    <p>
      Access to reliable electricity should not limit what people
      can achieve. Yet many small businesses, students and artisans
      face challenges accessing affordable, dependable power.
    </p>
    <p>
      JuaConnect connects people to shared solar energy hubs where
      they can discover equipment, compare tariffs, reserve services
      and access portable battery solutions.
    </p>
    <a href="/explore" className="primary-button">
      Explore Energy Hubs <span>→</span>
    </a>
  </div>

  <div className="about-highlight">
    <span className="about-highlight-label">OUR PURPOSE</span>
    <h3>Making clean energy more accessible, practical and affordable.</h3>
    <div className="about-highlight-line"></div>
    <span className="about-highlight-footer">CLEAN ENERGY. GREATER POSSIBILITIES.</span>
  </div>
</section>

<section className="how-it-works-section" id="how-it-works">
  <div className="how-heading">
    <span className="eyebrow">SIMPLE. ACCESSIBLE. RELIABLE.</span>
    <h2>Clean energy access, made simple.</h2>
    <p>
      From finding a nearby hub to powering your next project,
      JuaConnect makes accessing shared solar energy straightforward.
    </p>
  </div>

  <div className="steps-grid">
    <div className="step-card">
      <span className="step-number">01</span>
      <h3>Discover a hub</h3>
      <p>Find energy hubs in your area and explore the services available.</p>
    </div>

    <div className="step-card">
      <span className="step-number">02</span>
      <h3>Compare your options</h3>
      <p>Review equipment, available capacity and tariffs before choosing.</p>
    </div>

    <div className="step-card">
      <span className="step-number">03</span>
      <h3>Calculate your cost</h3>
      <p>Estimate your expected energy costs using the tariff calculator.</p>
    </div>

    <div className="step-card">
      <span className="step-number">04</span>
      <h3>Book a time slot</h3>
      <p>Select an available equipment bay and reserve your session.</p>
    </div>

    <div className="step-card">
      <span className="step-number">05</span>
      <h3>Access clean energy</h3>
      <p>Visit your hub and access your reserved service or request a battery loan.</p>
    </div>
  </div>
</section>


      <footer className="footer">
        <a href="/" className="brand footer-brand">
          <span className="brand-mark">J</span>
          <span>JuaConnect</span>
        </a>
        <p>Clean energy, within reach.</p>
        <span className="footer-copy">© 2026 JuaConnect</span>
      </footer>
    </main>
  )
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/explore" element={<ExplorePage />} />
        <Route path="/hubs/:id" element={<HubDetailsPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/my-bookings" element={<BookingsPage />} />
        <Route path="/saved-hubs" element={<SavedHubsPage />} />
        <Route path="/calculator" element={<CalculatorPage />} />
        <Route path="/battery-loans" element={<BatteryLoansPage />} />
        <Route
          path="/operator"
          element={
            <ProtectedRoute allowedRoles={['OPERATOR', 'ADMIN']}>
              <OperatorDashboard />
            </ProtectedRoute>
          }
        />
      </Routes>
    </BrowserRouter>
  )
}

export default App
