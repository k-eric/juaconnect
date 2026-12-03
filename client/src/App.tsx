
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

      <section className="intro-section" id="how-it-works">
        <div>
          <span className="eyebrow">A BETTER WAY TO ACCESS ENERGY</span>
          <h2>Reliable power should be within everyone's reach.</h2>
        </div>
        <p>
          JuaConnect brings energy users and shared solar hubs together.
          Discover available equipment, compare tariffs and reserve the
          power resources that help you get things done.
        </p>
      </section>

      <footer className="footer" id="about">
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
            <ProtectedRoute allowedRoles={['OPERATOR']}>
              <OperatorDashboard />
            </ProtectedRoute>
          }
        />
      </Routes>
    </BrowserRouter>
  )
}

export default App
