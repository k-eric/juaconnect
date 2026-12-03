
import { useEffect, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { apiRequest } from '../lib/api'
import { useAuth } from '../context/AuthContext'

interface Bay {
  id: string
  equipmentId: string
  bayNumber: number
  availableCapacityWh: number
}

interface Equipment {
  id: string
  name: string
  description: string
  category: string
  powerWatts: number
  capacityWh: number
  quantity: number
  status: string
  bays: Bay[]
}

interface Tariff {
  id: string
  name: string
  pricePerKwh: string | number
  serviceFee: string | number
}

interface Hub {
  id: string
  name: string
  description: string | null
  address: string
  county: string
  latitude: number | null
  longitude: number | null
  equipment: Equipment[]
  tariffs: Tariff[]
}

function formatPrice(value: string | number) {
  return Number(value).toLocaleString('en-KE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}


export default function HubDetailsPage() {
  const { id } = useParams<{ id: string }>()
  const [hub, setHub] = useState<Hub | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const { user, token, loading: authLoading } = useAuth()

  const [selectedBayId, setSelectedBayId] = useState('')
  const [startTime, setStartTime] = useState('')
  const [endTime, setEndTime] = useState('')
  const [bookingSubmitting, setBookingSubmitting] = useState(false)
  const [bookingError, setBookingError] = useState('')
  const [bookingSuccess, setBookingSuccess] = useState('') 

  useEffect(() => {
    let active = true

    if (!id) {
      setError('Invalid energy hub.')
      setLoading(false)
      return
    }

    apiRequest<Hub>(`/hubs/${id}`)
      .then((data) => {
        if (active) setHub(data)
      })
      .catch((err: Error) => {
        if (active) {
          setError(err.message || 'Unable to load this energy hub.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [id])

  async function handleBookingSubmit(event: FormEvent<HTMLFormElement>) {
  event.preventDefault()

  setBookingError('')
  setBookingSuccess('')

  if (!user || !token) {
    setBookingError('Please log in to book equipment.')
    return
  }

  if (!selectedBayId || !startTime || !endTime) {
    setBookingError('Please complete all booking fields.')
    return
  }

  setBookingSubmitting(true)

  try {
    await apiRequest('/bookings', {
      method: 'POST',
      token,
      body: JSON.stringify({
        equipmentBayId: selectedBayId,
        startTime: new Date(startTime).toISOString(),
        endTime: new Date(endTime).toISOString(),
      }),
    })

    setBookingSuccess(
      'Your booking request has been submitted successfully.',
    )

    setSelectedBayId('')
    setStartTime('')
    setEndTime('')
  } catch (err) {
    setBookingError(
      err instanceof Error
        ? err.message
        : 'Unable to submit your booking.',
    )
  } finally {
    setBookingSubmitting(false)
  }
}

  if (loading) {
    return (
      <main className="hub-details-page">
        <div className="hub-details-message">
          Loading hub details...
        </div>
      </main>
    )
  }

  if (error || !hub) {
    return (
      <main className="hub-details-page">
        <div className="hub-details-message">
          <h2>Energy hub unavailable</h2>
          <p>{error || 'We could not find this energy hub.'}</p>
          <Link to="/explore" className="details-back-link">
            Back to Explore Hubs
          </Link>
        </div>
      </main>
    )
  }

  const availableEquipment = hub.equipment.filter(
    (item) => item.status === 'AVAILABLE',
  )

  return (
    <main className="hub-details-page">
      <header className="hub-details-header">
        <Link to="/" className="explore-brand">
          <span className="explore-brand-mark">J</span>
          <span>JuaConnect</span>
        </Link>

        <Link to="/explore" className="details-back-link">
          Explore Hubs
        </Link>
      </header>

      <section className="hub-details-hero">
        <div className="hub-details-container">
          <div className="details-breadcrumb">
            <Link to="/explore">Explore Hubs</Link>
            <span>/</span>
            <span>{hub.county}</span>
          </div>

          <div className="hub-overview-layout">
            <div className="hub-overview-main">
              <div className="details-location-row">
                <span className="hub-location">{hub.county}</span>
                <span className="hub-status">
                  {availableEquipment.length > 0
                    ? 'Equipment available'
                    : 'Check availability'}
                </span>
              </div>

              <h1>{hub.name}</h1>

              <p className="details-address">{hub.address}</p>

              <p className="details-description">
                {hub.description ||
                  'A shared clean energy facility serving the local community.'}
              </p>
            </div>

            <div className="details-summary">
              <div>
                <strong>{hub.equipment.length}</strong>
                <span>Equipment types</span>
              </div>

              <div>
                <strong>{availableEquipment.length}</strong>
                <span>Available types</span>
              </div>

              <div>
                <strong>{hub.tariffs.length}</strong>
                <span>Active tariffs</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="hub-details-content">
        <div className="hub-details-container">
          <section className="details-section">
            <div className="details-section-heading">
              <div>
                <span className="explore-eyebrow">EQUIPMENT AND FACILITIES</span>
                <h2>Available equipment</h2>
                <p>
                  Review the equipment, specifications and listed quantities
                  available at this location.
                </p>
              </div>

              <span className="details-section-count">
                {hub.equipment.length} listed
              </span>
            </div>

            {hub.equipment.length > 0 ? (
              <div className="details-equipment-grid">
                {hub.equipment.map((item) => (
                  <article className="details-equipment-card" key={item.id}>
                    <div className="details-equipment-top">
                      <span className="details-category">
                        {item.category.replaceAll('_', ' ')}
                      </span>

                      <span
                        className={`equipment-status equipment-${item.status.toLowerCase()}`}
                      >
                        {item.status.replace('_', ' ').toLowerCase()}
                      </span>
                    </div>

                    <h3>{item.name}</h3>

                    <p>
                      {item.description ||
                        'Equipment details are available on request.'}
                    </p>

                    <div className="details-equipment-specs">
                      <div>
                        <span>Power rating</span>
                        <strong>{item.powerWatts.toLocaleString()} W</strong>
                      </div>

                      <div>
                        <span>Rated capacity</span>
                        <strong>
                          {item.capacityWh !== null
                            ? `${item.capacityWh.toLocaleString()} Wh`
                            : 'Not specified'}
                        </strong>
                      </div>

                      <div>
                        <span>Listed quantity</span>
                        <strong>{item.quantity} units</strong>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="explore-message">
                No equipment has been listed at this hub yet.
              </div>
            )}
          </section>

          <section className="details-section details-pricing-section">
            <div className="details-section-heading">
              <div>
                <span className="explore-eyebrow">PRICING INFORMATION</span>
                <h2>Energy tariffs</h2>
                <p>
                  Understand the energy rates and service fees before booking.
                </p>
              </div>

              <span className="details-section-count">
                {hub.tariffs.length} active
              </span>
            </div>

            {hub.tariffs.length > 0 ? (
              <div className="details-tariff-grid">
                {hub.tariffs.map((tariff) => (
                  <article className="details-tariff-card" key={tariff.id}>
                    <h3>{tariff.name}</h3>

                    <div className="details-tariff-price">
                      KSh {formatPrice(tariff.pricePerKwh)}
                      <span>per kWh</span>
                    </div>

                    <div className="details-tariff-fee">
                      <span>Service fee</span>
                      <strong>KSh {formatPrice(tariff.serviceFee)}</strong>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="explore-message">
                No active tariffs are currently listed.
              </div>
            )}
          </section>

          <section className="details-booking-section">
  <div className="details-section-heading">
    <div>
      <span className="explore-eyebrow">EQUIPMENT RESERVATION</span>
      <h2>Book an energy session</h2>
      <p>
        Select an available equipment bay and choose your preferred
        time slot.
      </p>
    </div>
  </div>

  {!authLoading && !user ? (
    <div className="details-booking-intro">
      <div>
        <h2>Log in to make a booking</h2>
        <p>
          You need a customer account to reserve equipment at this hub.
        </p>
      </div>
      <Link to="/login" className="explore-search-button">
        Log in
      </Link>
    </div>
  ) : user?.role !== 'CUSTOMER' && !authLoading ? (
    <div className="explore-message">
      Only customer accounts can book equipment.
    </div>
  ) : (
    <form
      className="details-booking-form"
      onSubmit={handleBookingSubmit}
    >
      <div className="details-booking-field">
        <label htmlFor="booking-bay">Equipment bay</label>
        <select
          id="booking-bay"
          value={selectedBayId}
          onChange={(event) => setSelectedBayId(event.target.value)}
          required
        >
          <option value="">Select an available bay</option>
          {availableEquipment
            .filter((equipment) => equipment.status === 'AVAILABLE')
            .flatMap((equipment) =>
              (equipment.bays ?? []).map((bay) => ({
                ...bay,
                equipmentName: equipment.name,
              })),
            )
            .map((bay) => (
              <option
                key={bay.id}
                value={bay.id}
                disabled={bay.availableCapacityWh <= 0}
              >
                {bay.equipmentName} — Bay {bay.bayNumber} (
                {bay.availableCapacityWh.toLocaleString()} Wh available)
              </option>
            ))}
        </select>
      </div>

      <div className="details-booking-fields">
        <div className="details-booking-field">
          <label htmlFor="booking-start">Start time</label>
          <input
            id="booking-start"
            type="datetime-local"
            value={startTime}
            onChange={(event) => setStartTime(event.target.value)}
            min={new Date(Date.now() - new Date().getTimezoneOffset() * 60000 + 60000)
  .toISOString()
  .slice(0, 16)}
            required
          />
        </div>

        <div className="details-booking-field">
          <label htmlFor="booking-end">End time</label>
          <input
            id="booking-end"
            type="datetime-local"
            value={endTime}
            onChange={(event) => setEndTime(event.target.value)}
            min={startTime || undefined}
            required
          />
        </div>
      </div>

      {bookingError && (
        <p className="details-booking-error">{bookingError}</p>
      )}

      {bookingSuccess && (
        <p className="details-booking-success">{bookingSuccess}</p>
      )}

      <button
        type="submit"
        className="explore-search-button"
        disabled={bookingSubmitting || authLoading}
      >
        {bookingSubmitting ? 'Submitting...' : 'Request booking'}
      </button>

      <p className="details-booking-note">
        Your request will be checked against bay availability and
        energy capacity before confirmation.
      </p>
    </form>
  )}
</section>

          <div className="details-bottom-navigation">
            <Link to="/explore" className="details-back-link">
              Back to all energy hubs
            </Link>
          </div>
        </div>
      </section>

      <footer className="explore-footer">
        <div className="explore-container">
          <span>JuaConnect</span>
          <span>Connecting communities to clean energy.</span>
        </div>
      </footer>
    </main>
  )
}
