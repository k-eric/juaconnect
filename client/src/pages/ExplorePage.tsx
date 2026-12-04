
import { useEffect, useMemo, useState } from 'react'
import { apiRequest } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { Link, useNavigate } from 'react-router-dom'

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

export default function ExplorePage() {
  const { user, token, loading: authLoading } = useAuth()
  const navigate = useNavigate()

  const [hubs, setHubs] = useState<Hub[]>([])
  const [search, setSearch] = useState('')
  const [selectedCounty, setSelectedCounty] = useState('All counties')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [savedHubIds, setSavedHubIds] = useState<string[]>([])
  const [savingHubId, setSavingHubId] = useState<string | null>(null)
  const [savedHubError, setSavedHubError] = useState('')

  useEffect(() => {
    let active = true

    apiRequest<Hub[]>('/hubs')
      .then((data) => {
        if (active) setHubs(data)
      })
      .catch((err: Error) => {
        if (active) setError(err.message || 'Unable to load energy hubs.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (authLoading) return

    if (!user || !token) {
      setSavedHubIds([])
      setSavedHubError('')
      return
    }

    let active = true

    apiRequest<SavedHub[]>('/saved-hubs', { token })
      .then((data) => {
        if (active) {
          setSavedHubIds(data.map((item) => item.hubId))
          setSavedHubError('')
        }
      })
      .catch((err: Error) => {
        if (active) {
          setSavedHubError(err.message || 'Unable to load saved hubs.')
        }
      })

    return () => {
      active = false
    }
  }, [user, token, authLoading])

  const counties = useMemo(
    () => ['All counties', ...new Set(hubs.map((hub) => hub.county))],
    [hubs],
  )

  const filteredHubs = useMemo(() => {
    const query = search.trim().toLowerCase()

    return hubs.filter((hub) => {
      const matchesSearch =
        !query ||
        hub.name.toLowerCase().includes(query) ||
        hub.address.toLowerCase().includes(query) ||
        hub.county.toLowerCase().includes(query) ||
        (hub.description || '').toLowerCase().includes(query)

      const matchesCounty =
        selectedCounty === 'All counties' ||
        hub.county === selectedCounty

      return matchesSearch && matchesCounty
    })
  }, [hubs, search, selectedCounty])

  async function handleSaveHub(hubId: string) {
    if (!user || !token) {
      navigate('/login')
      return
    }

    setSavingHubId(hubId)
    setSavedHubError('')

    try {
      if (savedHubIds.includes(hubId)) {
        await apiRequest<SavedHub>(`/saved-hubs/${hubId}`, {
          method: 'DELETE',
          token,
        })

        setSavedHubIds((current) =>
          current.filter((id) => id !== hubId),
        )
      } else {
        await apiRequest<SavedHub>('/saved-hubs', {
          method: 'POST',
          token,
          body: JSON.stringify({ hubId }),
        })

        setSavedHubIds((current) =>
          current.includes(hubId) ? current : [...current, hubId],
        )
      }
    } catch (err) {
      setSavedHubError(
        err instanceof Error ? err.message : 'Unable to update saved hubs.',
      )
    } finally {
      setSavingHubId(null)
    }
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

          {user ? (
            <>
              <Link to="/my-bookings">My bookings</Link>
              <Link to="/saved-hubs">Saved hubs</Link>
              <Link to="/battery-loans">Battery Loans</Link>

              {['ADMIN', 'OPERATOR'].includes(user.role) && (
                <>
                  <Link to="/operator">Operator Dashboard</Link>
                  <Link to="/operator?tab=calendar">
                    Weekly Capacity & Booking Calendar
                  </Link>
                </>
              )}
            </>
          ) : (
            <Link to="/login">Sign in</Link>
          )}
        </nav>
      </header>

      <section className="explore-hero">
        <div className="explore-container">
          <p className="explore-eyebrow">CLEAN ENERGY, WITHIN REACH</p>
          <h1>Find the right energy hub for your needs.</h1>
          <p className="explore-intro">
            Discover shared solar facilities, compare equipment and
            explore energy tariffs available at different locations.
          </p>

          <div className="explore-search">
            <input
              type="search"
              placeholder="Search by hub, location or county..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search energy hubs"
            />

            <select
              value={selectedCounty}
              onChange={(event) => setSelectedCounty(event.target.value)}
              aria-label="Filter by county"
            >
              {counties.map((county) => (
                <option key={county} value={county}>
                  {county}
                </option>
              ))}
            </select>
          </div>

          <p className="explore-result-count">
            {loading
              ? 'Finding available energy hubs...'
              : `${filteredHubs.length} ${filteredHubs.length === 1 ? 'hub' : 'hubs'} found`}
          </p>
        </div>
      </section>

      <section className="explore-results">
        <div className="explore-container">
          <div className="explore-section-heading">
            <div>
              <p className="explore-eyebrow">THE NETWORK</p>
              <h2>Explore energy hubs</h2>
            </div>
          </div>

          {savedHubError && (
            <div className="explore-message explore-error" role="alert">
              {savedHubError}
            </div>
          )}

          {loading && (
            <div className="explore-message">
              Loading energy hubs...
            </div>
          )}

          {!loading && error && (
            <div className="explore-message explore-error">
              <h3>We couldn't load the hubs.</h3>
              <p>{error}</p>
              <button onClick={() => window.location.reload()}>
                Try again
              </button>
            </div>
          )}

          {!loading && !error && filteredHubs.length === 0 && (
            <div className="explore-message">
              <h3>No energy hubs found.</h3>
              <p>
                Try another search term or select a different county.
              </p>
            </div>
          )}

          {!loading && !error && filteredHubs.length > 0 && (
            <div className="hub-grid">
              {filteredHubs.map((hub) => {
                const availableEquipment = hub.equipment.filter(
                  (item) => item.status === 'AVAILABLE',
                ).length

                const tariff = hub.tariffs[0]
                const isSaved = savedHubIds.includes(hub.id)
                const isSaving = savingHubId === hub.id

                return (
                  <article
                    className="hub-card"
                    key={hub.id}
                    onClick={() => navigate(`/hubs/${hub.id}`)}
                    role="link"
                    tabIndex={0}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        navigate(`/hubs/${hub.id}`)
                      }
                    }}
                  >
                    <div className="hub-card-top">
                      <span className="hub-location">{hub.county}</span>

                      <button
                        type="button"
                        className={`hub-save-button ${isSaved ? 'is-saved' : ''}`}
                        disabled={isSaving || authLoading}
                        onClick={(event) => {
                          event.stopPropagation()
                          void handleSaveHub(hub.id)
                        }}
                      >
                        {isSaving
                          ? 'Please wait...'
                          : isSaved
                            ? 'Remove saved'
                            : 'Save hub'}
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
                            <span className="hub-info-label">
                              {tariff.name}
                            </span>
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
