
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { apiRequest } from '../lib/api'
import { useAuth } from '../context/AuthContext'

interface Hub {
  id: string
  name: string
  county: string
  isActive: boolean
}

interface BatteryLoan {
  id: string
  hubId: string
  batteryModel: string
  capacityWh: number
  dailyRate: string | number
  status: string
  dueAt: string | null
  overdueFee: string | number | null
  createdAt: string
  returnedAt: string | null
}

function formatPrice(value: string | number) {
  return Number(value).toLocaleString('en-KE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function formatDate(value: string | null) {
  if (!value) return 'Not set'
  return new Date(value).toLocaleDateString('en-KE', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function statusClass(status: string) {
  return `loan-status loan-status-${status.toLowerCase()}`
}

export default function BatteryLoansPage() {
  const { token, loading: authLoading } = useAuth()

  const [hubs, setHubs] = useState<Hub[]>([])
  const [loans, setLoans] = useState<BatteryLoan[]>([])
  const [hubId, setHubId] = useState('')
  const [batteryModel, setBatteryModel] = useState('')
  const [capacityWh, setCapacityWh] = useState('5000')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function refreshLoans() {
    if (!token) return
    const data = await apiRequest<BatteryLoan[]>('/battery-loans/my-loans', {
      token,
    })
    setLoans(data)
  }

  useEffect(() => {
    if (authLoading) return

    if (!token) {
      setLoading(false)
      return
    }

    let active = true

    Promise.all([
      apiRequest<Hub[]>('/hubs'),
      apiRequest<BatteryLoan[]>('/battery-loans/my-loans', { token }),
    ])
      .then(([hubData, loanData]) => {
        if (!active) return

        const activeHubs = hubData.filter((hub) => hub.isActive)
        setHubs(activeHubs)
        setLoans(loanData)

        if (activeHubs.length > 0) {
          setHubId(activeHubs[0].id)
        }
      })
      .catch((err: Error) => {
        if (active) setError(err.message || 'Unable to load battery loans.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [token, authLoading])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!token) return

    setSubmitting(true)
    setError('')
    setSuccess('')

    try {
      await apiRequest<BatteryLoan>('/battery-loans', {
        method: 'POST',
        token,
        body: JSON.stringify({
          hubId,
          batteryModel: batteryModel.trim(),
          capacityWh: Number(capacityWh),
        }),
      })

      setBatteryModel('')
      setCapacityWh('5000')
      setSuccess('Your battery loan request has been submitted.')
      await refreshLoans()
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to submit your loan request.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  async function handleRefresh() {
    setLoading(true)
    setError('')

    try {
      await refreshLoans()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to refresh loans.')
    } finally {
      setLoading(false)
    }
  }

  if (authLoading || loading) {
    return (
      <main className="explore-page">
        <div className="explore-container">
          <div className="explore-message">Loading battery loans...</div>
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
              <h3>Sign in to manage battery loans.</h3>
              <p>Sign in to request a portable battery and track your requests.</p>
              <Link to="/login" className="primary-button">Sign in</Link>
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
          <Link to="/calculator">Tariff calculator</Link>
        </nav>
      </header>

      <section className="explore-hero">
        <div className="explore-container">
          <p className="explore-eyebrow">PORTABLE CLEAN ENERGY</p>
          <h1>Battery loans.</h1>
          <p className="explore-intro">
            Request portable battery equipment from an active energy hub
            and track your loan status from request to return.
          </p>
        </div>
      </section>

      <section className="explore-results">
        <div className="explore-container">
          <div className="loan-layout">
            <form className="loan-form" onSubmit={handleSubmit}>
              <p className="explore-eyebrow">NEW REQUEST</p>
              <h2>Request a battery</h2>
              <p className="loan-description">
                Submit your preferred battery details. The hub operator
                will review your request and confirm the rental terms.
              </p>

              {error && (
                <div className="explore-message explore-error" role="alert">
                  {error}
                </div>
              )}

              {success && (
                <div className="explore-message loan-success" role="status">
                  {success}
                </div>
              )}

              <div className="calculator-field">
                <label htmlFor="loan-hub">Energy hub</label>
                <select
                  id="loan-hub"
                  value={hubId}
                  onChange={(event) => setHubId(event.target.value)}
                  required
                  disabled={hubs.length === 0}
                >
                  {hubs.length === 0 && (
                    <option value="">No active hubs available</option>
                  )}
                  {hubs.map((hub) => (
                    <option value={hub.id} key={hub.id}>
                      {hub.name} — {hub.county}
                    </option>
                  ))}
                </select>
              </div>

              <div className="calculator-field">
                <label htmlFor="battery-model">Battery model or type</label>
                <input
                  id="battery-model"
                  value={batteryModel}
                  onChange={(event) => setBatteryModel(event.target.value)}
                  placeholder="e.g. Portable LiFePO4 battery"
                  minLength={2}
                  required
                />
              </div>

              <div className="calculator-field">
                <label htmlFor="battery-capacity">Required capacity (Wh)</label>
                <input
                  id="battery-capacity"
                  type="number"
                  min="1"
                  step="1"
                  value={capacityWh}
                  onChange={(event) => setCapacityWh(event.target.value)}
                  required
                />
              </div>

              <button
                type="submit"
                className="primary-button"
                disabled={submitting || hubs.length === 0}
              >
                {submitting ? 'Submitting request...' : 'Submit loan request'}
              </button>
            </form>

            <div className="loan-info">
              <p className="explore-eyebrow">HOW IT WORKS</p>
              <h2>From request to return</h2>

              <div className="loan-step">
                <span>01</span>
                <div>
                  <strong>Request</strong>
                  <p>Submit your preferred battery model and capacity.</p>
                </div>
              </div>
              <div className="loan-step">
                <span>02</span>
                <div>
                  <strong>Operator approval</strong>
                  <p>The operator reviews your request and sets the daily rental rate and return deadline.</p>
                </div>
              </div>
              <div className="loan-step">
                <span>03</span>
                <div>
                  <strong>Collection</strong>
                  <p>Once approved, the operator activates the loan.</p>
                </div>
              </div>
              <div className="loan-step">
                <span>04</span>
                <div>
                  <strong>Return</strong>
                  <p>Return the battery by the agreed deadline to avoid overdue fees.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="loan-history">
            <div className="explore-section-heading">
              <div>
                <p className="explore-eyebrow">YOUR RECORD</p>
                <h2>My battery loans</h2>
              </div>
              <button
                type="button"
                className="loan-refresh-button"
                onClick={handleRefresh}
                disabled={loading}
              >
                Refresh status
              </button>
            </div>

            {error && (
              <div className="explore-message explore-error" role="alert">
                {error}
              </div>
            )}

            {loans.length === 0 ? (
              <div className="explore-message">
                <h3>No battery loan requests yet.</h3>
                <p>Your requests and their progress will appear here.</p>
              </div>
            ) : (
              <div className="loan-list">
                {loans.map((loan) => (
                  <article className="loan-card" key={loan.id}>
                    <div className="loan-card-header">
                      <div>
                        <h3>{loan.batteryModel}</h3>
                        <p>{Number(loan.capacityWh).toLocaleString()} Wh</p>
                      </div>
                      <span className={statusClass(loan.status)}>
                        {loan.status.replace('_', ' ')}
                      </span>
                    </div>

                    <div className="loan-card-details">
                      <div>
                        <span>REQUESTED</span>
                        <strong>{formatDate(loan.createdAt)}</strong>
                      </div>
                      <div>
                        <span>DAILY RATE</span>
                        <strong>
                          {Number(loan.dailyRate) > 0
                            ? `KSh ${formatPrice(loan.dailyRate)}`
                            : 'Pending approval'}
                        </strong>
                      </div>
                      <div>
                        <span>RETURN DEADLINE</span>
                        <strong>{formatDate(loan.dueAt)}</strong>
                      </div>
                      <div>
                        <span>OVERDUE FEE</span>
                        <strong>KSh {formatPrice(loan.overdueFee ?? 0)}</strong>
                      </div>
                    </div>

                    {loan.returnedAt && (
                      <p className="loan-returned">
                        Returned on {formatDate(loan.returnedAt)}
                      </p>
                    )}
                  </article>
                ))}
              </div>
            )}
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
