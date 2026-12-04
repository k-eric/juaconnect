
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiRequest } from '../lib/api'
import { useAuth } from '../context/AuthContext'

interface Booking {
  id: string
  startTime: string
  endTime: string
  energyRequiredWh: number | null
  estimatedCost: string | number
  finalCost: string | number | null
  status:
    | 'PENDING'
    | 'CONFIRMED'
    | 'ACTIVE'
    | 'COMPLETED'
    | 'CANCELLED'
    | 'REJECTED'
  createdAt: string
  equipmentBay: {
    bayNumber: number
    equipment: {
      name: string
      powerWatts: number
      hub: {
        id: string
        name: string
        address: string
        county: string
      }
    }
  }
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString('en-KE', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function formatTime(value: string) {
  return new Date(value).toLocaleTimeString('en-KE', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatMoney(value: string | number | null) {
  if (value === null) return 'Not available'

  return `KSh ${Number(value).toLocaleString('en-KE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

function formatStatus(status: Booking['status']) {
  return status.charAt(0) + status.slice(1).toLowerCase()
}

export default function BookingsPage() {
  const { token, user } = useAuth()
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [cancellingId, setCancellingId] = useState<string | null>(null)
  const [cancelError, setCancelError] = useState('')

  async function cancelBooking(bookingId: string) {
    const confirmed = window.confirm(
      'Are you sure you want to cancel this booking? The reserved energy capacity will be released.',
    )

    if (!confirmed || !token) return

    setCancellingId(bookingId)
    setCancelError('')

    try {
      const updatedBooking = await apiRequest<Booking>(
        `/bookings/${bookingId}/cancel`,
        {
          method: 'PATCH',
          token,
        },
      )

      setBookings((currentBookings) =>
        currentBookings.map((booking) =>
          booking.id === bookingId
            ? { ...booking, status: updatedBooking.status }
            : booking,
        ),
      )
    } catch (err) {
      setCancelError(
        err instanceof Error
          ? err.message
          : 'Unable to cancel this booking.',
      )
    } finally {
      setCancellingId(null)
    }
  }

  useEffect(() => {
    let active = true

    if (!token) {
      setLoading(false)
      return
    }

    apiRequest<Booking[]>('/bookings/my-bookings', { token })
      .then((data) => {
        if (active) setBookings(data)
      })
      .catch((err: Error) => {
        if (active) {
          setError(err.message || 'Unable to load your bookings.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [token])

  if (!token) {
    return (
      <main className="bookings-page">
        <header className="bookings-header">
          <Link to="/" className="bookings-brand">
            <span className="bookings-brand-mark">J</span>
            JuaConnect
          </Link>
        </header>

        <section className="bookings-empty">
          <h1>Sign in to view your bookings</h1>
          <p>Your booking history will appear here once you sign in.</p>
          <Link to="/login" className="bookings-primary-button">
            Sign in
          </Link>
        </section>
      </main>
    )
  }

  return (
    <main className="bookings-page">
      <header className="bookings-header">
        <Link to="/" className="bookings-brand">
          <span className="bookings-brand-mark">J</span>
          JuaConnect
        </Link>

        <nav className="bookings-nav">
  <Link to="/explore">Explore hubs</Link>
  <Link to="/my-bookings" className="bookings-nav-active">
    My bookings
  </Link>
  <Link to="/saved-hubs">Saved hubs</Link>
  <Link to="/battery-loans">Battery Loans</Link>
  <span>{user?.fullName || user?.email}</span>
</nav>
      </header>

      <section className="bookings-hero">
        <div>
          <p className="bookings-eyebrow">YOUR ENERGY SESSIONS</p>
          <h1>My bookings</h1>
          <p>
            View your reservations, check session details and keep
            track of your clean energy access.
          </p>
        </div>

        <Link to="/explore" className="bookings-primary-button">
          Explore hubs <span>→</span>
        </Link>
      </section>

      <section className="bookings-content">
        <div className="bookings-section-heading">
          <div>
            <p className="bookings-eyebrow">BOOKING HISTORY</p>
            <h2>Your reservations</h2>
          </div>
          {!loading && !error && (
            <span className="bookings-count">
              {bookings.length} {bookings.length === 1 ? 'booking' : 'bookings'}
            </span>
          )}
        </div>

        {loading && (
          <div className="bookings-message">
            Loading your bookings...
          </div>
        )}

        {!loading && error && (
          <div className="bookings-message bookings-error">
            <h3>We couldn't load your bookings.</h3>
            <p>{error}</p>
            <button onClick={() => window.location.reload()}>
              Try again
            </button>
          </div>
        )}

        {cancelError && (
          <div className="bookings-message bookings-error">
            {cancelError}
          </div>
        )}

        {!loading && !error && bookings.length === 0 && (
          <div className="bookings-message">
            <h3>No bookings yet.</h3>
            <p>
              When you reserve equipment at an energy hub, your
              reservations will appear here.
            </p>
            <Link to="/explore" className="bookings-primary-button">
              Find an energy hub
            </Link>
          </div>
        )}

        {!loading && !error && bookings.length > 0 && (
          <div className="booking-list">
            {bookings.map((booking) => {
              const equipment = booking.equipmentBay.equipment
              const hub = equipment.hub

              return (
                <article className="booking-card" key={booking.id}>
                  <div className="booking-card-top">
                    <div>
                      <p className="booking-hub-label">ENERGY HUB</p>
                      <h3>{hub.name}</h3>
                      <p className="booking-location">
                        {hub.address}, {hub.county}
                      </p>
                    </div>

                    <span
                      className={`booking-status booking-status-${booking.status.toLowerCase()}`}
                    >
                      {formatStatus(booking.status)}
                    </span>
                  </div>

                  <div className="booking-divider" />

                  <div className="booking-details">
                    <div>
                      <span className="booking-detail-label">EQUIPMENT</span>
                      <strong>{equipment.name}</strong>
                      <span>{equipment.powerWatts.toLocaleString()} W</span>
                    </div>

                    <div>
                      <span className="booking-detail-label">EQUIPMENT BAY</span>
                      <strong>Bay {booking.equipmentBay.bayNumber}</strong>
                    </div>

                    <div>
                      <span className="booking-detail-label">SESSION DATE</span>
                      <strong>{formatDate(booking.startTime)}</strong>
                      <span>
                        {formatTime(booking.startTime)} – {formatTime(booking.endTime)}
                      </span>
                    </div>

                    <div>
                      <span className="booking-detail-label">ENERGY REQUIRED</span>
                      <strong>
                        {booking.energyRequiredWh !== null
                          ? `${booking.energyRequiredWh.toLocaleString()} Wh`
                          : 'Not recorded'}
                      </strong>
                    </div>
                  </div>

                  <div className="booking-card-bottom">
                    <div>
                      <span className="booking-detail-label">
                        {booking.finalCost !== null ? 'FINAL COST' : 'ESTIMATED COST'}
                      </span>
                      <strong>
                        {formatMoney(booking.finalCost ?? booking.estimatedCost)}
                      </strong>
                    </div>

                    <span className="booking-created">
                      Requested {formatDate(booking.createdAt)}
                    </span>
                  </div>

                  {(booking.status === 'PENDING' ||
                    booking.status === 'CONFIRMED') && (
                    <div className="booking-card-actions">
                      <button
                        type="button"
                        className="booking-cancel-button"
                        onClick={() => cancelBooking(booking.id)}
                        disabled={cancellingId === booking.id}
                      >
                        {cancellingId === booking.id
                          ? 'Cancelling...'
                          : 'Cancel booking'}
                      </button>
                    </div>
                  )}
                </article>
              )
            })}
          </div>
        )}
      </section>

      <footer className="bookings-footer">
        <span>JuaConnect</span>
        <span>Connecting communities to clean energy.</span>
      </footer>
    </main>
  )
}
