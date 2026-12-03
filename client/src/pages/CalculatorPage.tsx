
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiRequest } from '../lib/api'

interface Tariff {
  id: string
  name: string
  pricePerKwh: string | number
  serviceFee: string | number
}

interface Hub {
  id: string
  name: string
  county: string
  address: string
  tariffs: Tariff[]
}

function formatPrice(value: number) {
  return value.toLocaleString('en-KE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

export default function CalculatorPage() {
  const [hubs, setHubs] = useState<Hub[]>([])
  const [hubId, setHubId] = useState('')
  const [tariffId, setTariffId] = useState('')
  const [energyWh, setEnergyWh] = useState('1000')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    apiRequest<Hub[]>('/hubs')
      .then((data) => {
        setHubs(data)
        if (data.length > 0) setHubId(data[0].id)
      })
      .catch((err: Error) => {
        setError(err.message || 'Unable to load energy hubs.')
      })
      .finally(() => setLoading(false))
  }, [])

  const selectedHub = hubs.find((hub) => hub.id === hubId)

  const tariffs = selectedHub?.tariffs ?? []

  const selectedTariff = tariffs.find(
    (tariff) => tariff.id === tariffId,
  ) ?? tariffs[0]

  useEffect(() => {
    setTariffId('')
  }, [hubId])

  const estimate = useMemo(() => {
    const consumption = Number(energyWh)

    if (
      !selectedTariff ||
      !Number.isFinite(consumption) ||
      consumption <= 0
    ) {
      return null
    }

    const energyCost =
      (consumption / 1000) * Number(selectedTariff.pricePerKwh)

    const serviceFee = Number(selectedTariff.serviceFee)

    return {
      energyCost,
      serviceFee,
      total: energyCost + serviceFee,
    }
  }, [energyWh, selectedTariff])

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
        </nav>
      </header>

      <section className="explore-hero">
        <div className="explore-container">
          <p className="explore-eyebrow">PLAN YOUR ENERGY COSTS</p>
          <h1>Tariff calculator.</h1>
          <p className="explore-intro">
            Estimate the cost of accessing energy at your preferred
            shared solar hub before making a booking.
          </p>
        </div>
      </section>

      <section className="explore-results">
        <div className="explore-container">
          <div className="explore-section-heading">
            <div>
              <p className="explore-eyebrow">COST ESTIMATION</p>
              <h2>Calculate your energy costs</h2>
            </div>
          </div>

          {loading && (
            <div className="explore-message">Loading energy tariffs...</div>
          )}

          {error && (
            <div className="explore-message explore-error" role="alert">
              {error}
            </div>
          )}

          {!loading && !error && hubs.length === 0 && (
            <div className="explore-message">
              No energy hubs are currently available.
            </div>
          )}

          {!loading && !error && hubs.length > 0 && (
            <div className="calculator-layout">
              <div className="calculator-form">
                <div className="calculator-field">
                  <label htmlFor="calculator-hub">Energy hub</label>
                  <select
                    id="calculator-hub"
                    value={hubId}
                    onChange={(event) => setHubId(event.target.value)}
                  >
                    {hubs.map((hub) => (
                      <option key={hub.id} value={hub.id}>
                        {hub.name} — {hub.county}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="calculator-field">
                  <label htmlFor="calculator-tariff">Energy tariff</label>
                  <select
                    id="calculator-tariff"
                    value={selectedTariff?.id ?? ''}
                    onChange={(event) => setTariffId(event.target.value)}
                    disabled={tariffs.length === 0}
                  >
                    {tariffs.map((tariff) => (
                      <option key={tariff.id} value={tariff.id}>
                        {tariff.name}
                      </option>
                    ))}
                  </select>
                  {tariffs.length === 0 && (
                    <small>No tariffs are listed for this hub.</small>
                  )}
                </div>

                <div className="calculator-field">
                  <label htmlFor="calculator-energy">
                    Expected energy consumption (Wh)
                  </label>
                  <input
                    id="calculator-energy"
                    type="number"
                    min="1"
                    step="1"
                    value={energyWh}
                    onChange={(event) => setEnergyWh(event.target.value)}
                    placeholder="e.g. 1000"
                  />
                  <small>
                    1,000 Wh is equivalent to 1 kWh.
                  </small>
                </div>

                {selectedTariff && (
                  <div className="calculator-rate">
                    <span>Energy rate</span>
                    <strong>
                      KSh {formatPrice(Number(selectedTariff.pricePerKwh))} / kWh
                    </strong>
                    <span>Service fee</span>
                    <strong>
                      KSh {formatPrice(Number(selectedTariff.serviceFee))}
                    </strong>
                  </div>
                )}
              </div>

              <div className="calculator-result">
                <p className="explore-eyebrow">ESTIMATED SESSION COST</p>
                {estimate ? (
                  <>
                    <h2>KSh {formatPrice(estimate.total)}</h2>
                    <div className="calculator-breakdown">
                      <div>
                        <span>Energy cost</span>
                        <strong>KSh {formatPrice(estimate.energyCost)}</strong>
                      </div>
                      <div>
                        <span>Service fee</span>
                        <strong>KSh {formatPrice(estimate.serviceFee)}</strong>
                      </div>
                      <div>
                        <span>Consumption</span>
                        <strong>
                          {formatPrice(Number(energyWh))} Wh
                        </strong>
                      </div>
                    </div>
                  </>
                ) : (
                  <p>Enter a valid energy consumption to see your estimate.</p>
                )}

                <p className="calculator-disclaimer">
                  This is an estimate based on the selected hub's listed
                  tariff and service fee. Actual charges may vary.
                </p>

                {selectedHub && (
                  <Link
                    to={`/hubs/${selectedHub.id}`}
                    className="primary-button"
                  >
                    View hub details <span>→</span>
                  </Link>
                )}
              </div>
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
