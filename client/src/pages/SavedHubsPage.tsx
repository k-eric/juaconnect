
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { apiRequest } from '../lib/api'
import { useAuth } from '../context/AuthContext'

interface Equipment {
  id: string
  name: string
  description: string | null
  category: string
  powerWatts: number
  capacityWh: number | null
  quantity: number
  status: 'AVAILABLE' | 'UNAVAILABLE' | 'MAINTENANCE'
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
  equipment: Equipment[]
  tariffs: Tariff[]
}

interface SavedHub {
  id: string
  hubId: string
  userId: string
  createdAt: string
}

function formatPrice(value: string | number) {
  return Number(value).toLocaleString('en-KE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

export default function SavedHubsPage() {
  const { token, loading: authLoading } = useAuth()
  const navigate = useNavigate()

  const [hubs, setHubs] = useState<Hub[]>([])
  const [savedHubIds, setSavedHubIds] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [removingHubId, setRemovingHubId] = useState<string | null>(null)

  useEffect(() => {
    if (authLoading) return

    if (!token) {
      setLoading(false)
      return
    }

    let active = true

    Promise.all([
      apiRequest<SavedHub[]>('/saved-hubs', { token }),
      apiRequest<Hub[]>('/hubs'),
    ])
      .then(([savedData, hubData]) => {
        if (active) {
          setSavedHubIds(savedData.map((item) => item.hubId))
          setHubs(hubData)
        }
      })
      .catch((err: Error) => {
        if (active) {
          setError(err.message || 'Unable to load your saved hubs.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [token, authLoading])

  async function handleRemoveHub(hubId: string) {
    if (!token) return

    setRemovingHubId(hubId)
    setError('')

    try {
      await apiRequest<SavedHub>(`/saved-hubs/${hubId}`, {
        method: 'DELETE',
        token,
      })

      setSavedHubIds((current) =>
        current.filter((id) => id !== hubId),
      )
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to remove this saved hub.',
      )
    } finally {
      setRemovingHubId(null)
    }
  }

  const savedHubs = savedHubIds
    .map((id) => hubs.find((hub) => hub.id === id))
    .filter((hub): hub is Hub => hub !== undefined)

  if (authLoading || loading) {
    return (
      <main className="explore-page">
        <div className="explore-container">
          <div className="explore-message">Loading your saved hubs...</div>
        </div>
      </main>
    )
  }

  if (!token) {
    return (
      <main className="explore-page">
        <header className="explore-header">
          <Link to="/" className="explore-brand">
            <span className="explore-brand-mark">J</span>
            <span>JuaConnect</span>
          </Link>
        </header>

        <section className="explore-results">
          <div className="explore-container">
            <div className="explore-message">
              <h3>Sign in to view your saved hubs.</h3>
              <p>Your preferred energy hubs will appear here after signing in.</p>
              <Link to="/login" className="primary-button">
                Sign in
              </Link>
            </div>
          </div>
        </section>
      </main>
    )
  }

  return (
    <main className="explore-page">
      <header className="explore-header">
        <Link to="/" className="explore-brand">
          <span className="explore-brand-mark">J</span>
          <span>JuaConnect</span>
        </Link>

        <nav className="explore-nav">
  <Link to="/">Home</Link>
  <Link to="/explore">Explore hubs</Link>
  <Link to="/my-bookings">My bookings</Link>
  <Link to="/saved-hubs">Saved hubs</Link>
  <Link to="/calculator">Tariff Calculator</Link>
  <Link to="/battery-loans">Battery Loans</Link>
</nav>
      </header>

      <section className="explore-hero">
        <div className="explore-container">
          <p className="explore-eyebrow">YOUR PREFERRED LOCATIONS</p>
          <h1>Saved energy hubs.</h1>
          <p className="explore-intro">
            Keep your preferred clean energy facilities close.
            Compare their equipment and tariffs whenever you need them.
          </p>
          <p className="explore-result-count">
            {savedHubs.length} {savedHubs.length === 1 ? 'saved hub' : 'saved hubs'}
          </p>
        </div>
      </section>

      <section className="explore-results">
        <div className="explore-container">
          <div className="explore-section-heading">
            <div>
              <p className="explore-eyebrow">YOUR COLLECTION</p>
              <h2>My saved hubs</h2>
            </div>

            <Link to="/explore" className="primary-button">
              Explore more hubs <span>→</span>
            </Link>
          </div>

          {error && (
            <div className="explore-message explore-error" role="alert">
              {error}
            </div>
          )}

          {!error && savedHubIds.length === 0 && (
            <div className="explore-message">
              <h3>You haven't saved any hubs yet.</h3>
              <p>
                Browse available energy hubs and save the locations
                you would like to visit.
              </p>
              <Link to="/explore" className="primary-button">
                Explore energy hubs
              </Link>
            </div>
          )}

          {!error && savedHubIds.length > 0 && savedHubs.length === 0 && (
            <div className="explore-message">
              <h3>Your saved hubs are currently unavailable.</h3>
              <p>
                Return to Explore Hubs to discover available locations.
              </p>
              <Link to="/explore" className="primary-button">
                Explore energy hubs
              </Link>
            </div>
          )}

          {savedHubs.length > 0 && (
            <div className="hub-grid">
              {savedHubs.map((hub) => {
                const availableEquipment = hub.equipment.filter(
                  (item) => item.status === 'AVAILABLE',
                ).length

                const tariff = hub.tariffs[0]
                const isRemoving = removingHubId === hub.id

                return (
                  <article
                    className="hub-card"
                    key={hub.id}
                    onClick={() => navigate(`/hubs/${hub.id}`)}
                    role="link"
                    tabIndex={0}
                    onKeyDown={(event) => {
                      if (
                        event.key === 'Enter' &&
                        event.target === event.currentTarget
                      ) {
                        navigate(`/hubs/${hub.id}`)
                      }
                    }}
                  >
                    <div className="hub-card-top">
                      <span className="hub-location">{hub.county}</span>

                      <button
                        type="button"
                        className="hub-save-button is-saved"
                        disabled={isRemoving}
                        onClick={(event) => {
                          event.stopPropagation()
                          void handleRemoveHub(hub.id)
                        }}
                      >
                        {isRemoving ? 'Removing...' : 'Remove saved'}
                      </button>
                    </div>

                    <h3>{hub.name}</h3>
                    <p className="hub-address">{hub.address}</p>

                    <p className="hub-description">
                      {hub.description ||
                        'A shared clean energy facility serving the local community.'}
                    </p>

                    <div className="hub-card-divider" />

                    <div className="hub-card-info">
                      <div>
                        <span className="hub-info-label">EQUIPMENT</span>
                        <strong>{hub.equipment.length} types</strong>
                      </div>

                      <div>
                        <span className="hub-info-label">AVAILABLE TYPES</span>
                        <strong>{availableEquipment}</strong>
                      </div>
                    </div>

                    <div className="hub-equipment">
                      {hub.equipment.length > 0 ? (
                        hub.equipment.slice(0, 3).map((item) => (
                          <div className="hub-equipment-item" key={item.id}>
                            <div>
                              <strong>{item.name}</strong>
                              <span>
                                {item.powerWatts.toLocaleString()} W
                                {' · '}
                                {item.quantity} {item.quantity === 1 ? 'unit' : 'units'}
                              </span>
                            </div>

                            <span
                              className={`equipment-status equipment-${item.status.toLowerCase()}`}
                            >
                              {item.status.replace('_', ' ').toLowerCase()}
                            </span>
                          </div>
                        ))
                      ) : (
                        <p className="hub-no-equipment">
                          Equipment information not yet listed.
                        </p>
                      )}
                    </div>

                    <div className="hub-tariff">
                      {tariff ? (
                        <>
                          <div>
                            <span className="hub-info-label">{tariff.name}</span>
                            <strong>
                              KSh {formatPrice(tariff.pricePerKwh)}
                              <small> / kWh</small>
                            </strong>
                          </div>

                          <span className="hub-service-fee">
                            Service fee: KSh {formatPrice(tariff.serviceFee)}
                          </span>
                        </>
                      ) : (
                        <span className="hub-no-tariff">
                          Tariff information unavailable
                        </span>
                      )}
                    </div>
                  </article>
                )
              })}
            </div>
          )}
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
