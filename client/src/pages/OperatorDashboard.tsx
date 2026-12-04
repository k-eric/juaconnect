import { useEffect, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { apiRequest } from '../lib/api'
import { useAuth } from '../context/AuthContext'

interface Hub {
  id: string
  name: string
  address: string
  county: string
  description?: string
  isActive: boolean
}

interface Bay {
  id: string
  bayNumber: number
  availableCapacityWh: number
}

interface Equipment {
  id: string
  name: string
  category: string
  powerWatts: number
  capacityWh?: number
  status: string
  bays?: Bay[]
}

interface Tariff {
  id: string
  name: string
  pricePerKwh: number
  serviceFee: number
  isActive: boolean
}

interface Booking {
  id: string
  status: string
  startTime: string
  endTime: string
  energyRequiredWh?: number
  estimatedCost?: number
  user?: { fullName?: string; email?: string }
  equipmentBay?: {
    bayNumber: number
    equipment?: { name: string }
  }
}

interface Loan {
  id: string
  status: string
  dailyRate: number
  dueAt?: string
  overdueFee?: number
  user?: { fullName?: string; email?: string }
  hub?: { name: string; county: string }
}

type Tab = 'overview' | 'hubs' | 'bookings' | 'loans' | 'calendar'
function getCalendarDays(weekStart: Date) {
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(weekStart)
    date.setDate(weekStart.getDate() + index)
    return date
  })
}

function formatDateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export default function OperatorDashboard() {
  const { token: storedToken } = useAuth()
  const token = storedToken ?? undefined
  const [searchParams] = useSearchParams()

  const [tab, setTab] = useState<Tab>(() =>
    searchParams.get('tab') === 'calendar' ? 'calendar' : 'overview'
  )
  const [calendarWeek, setCalendarWeek] = useState(() => {
  const today = new Date()
  const monday = new Date(today)
  const day = monday.getDay()
  monday.setDate(monday.getDate() - (day === 0 ? 6 : day - 1))
  monday.setHours(0, 0, 0, 0)
  return monday
})
  const [hubs, setHubs] = useState<Hub[]>([])
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loans, setLoans] = useState<Loan[]>([])
  const [equipment, setEquipment] = useState<Equipment[]>([])
  const [tariffs, setTariffs] = useState<Tariff[]>([])
  const [selectedHubId, setSelectedHubId] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [dailyRate, setDailyRate] = useState('100')
  const [dueAt, setDueAt] = useState('')

  const [hubForm, setHubForm] = useState({
    name: '',
    address: '',
    county: '',
    description: '',
  })

  const [equipmentForm, setEquipmentForm] = useState({
    name: '',
    category: '',
    powerWatts: '',
    capacityWh: '',
    quantity: '1',
    description: '',
  })

  const [tariffForm, setTariffForm] = useState({
    name: '',
    pricePerKwh: '',
    serviceFee: '0',
  })

  const [capacityValues, setCapacityValues] = useState<Record<string, string>>({})
  const calendarDays = getCalendarDays(calendarWeek)

const weekBookings = bookings.filter((booking) => {
  const bookingDate = new Date(booking.startTime)
  const weekEnd = new Date(calendarWeek)
  weekEnd.setDate(weekEnd.getDate() + 7)

  return bookingDate >= calendarWeek && bookingDate < weekEnd
})

function changeCalendarWeek(direction: number) {
  setCalendarWeek((current) => {
    const next = new Date(current)
    next.setDate(next.getDate() + direction * 7)
    return next
  })
}

  async function loadHubDetails(hubId: string) {
    if (!hubId) {
      setEquipment([])
      setTariffs([])
      return
    }

    const [equipmentData, tariffData] = await Promise.all([
      apiRequest<Equipment[]>(`/equipment/hubs/${hubId}`),
      apiRequest<Tariff[]>(`/tariffs/hubs/${hubId}`),
    ])

    setEquipment(equipmentData)
    setTariffs(tariffData)
  }

  async function loadDashboard() {
    if (!token) return

    setLoading(true)
    setError('')

    try {
      const [hubData, bookingData, loanData] = await Promise.all([
        apiRequest<Hub[]>('/hubs/my-hubs', { token }),
        apiRequest<Booking[]>('/bookings/operator-bookings', { token }),
        apiRequest<Loan[]>('/battery-loans/operator-loans', { token }),
      ])

      setHubs(hubData)
      setBookings(bookingData)
      setLoans(loanData)

      const activeHubId =
        selectedHubId && hubData.some((hub) => hub.id === selectedHubId)
          ? selectedHubId
          : hubData[0]?.id || ''

      setSelectedHubId(activeHubId)

      if (activeHubId) {
        await loadHubDetails(activeHubId)
      } else {
        setEquipment([])
        setTariffs([])
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load dashboard data.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadDashboard()
  }, [token])

  useEffect(() => {
    if (!token || !selectedHubId) return

    loadHubDetails(selectedHubId).catch((err) => {
      setError(err instanceof Error ? err.message : 'Could not load hub details.')
    })
  }, [selectedHubId, token])

  async function runAction(action: () => Promise<unknown>, success: string) {
    setSaving(true)
    setError('')
    setMessage('')

    try {
      await action()
      setMessage(success)
      await loadDashboard()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The action could not be completed.')
    } finally {
      setSaving(false)
    }
  }

  async function createHub(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    await runAction(
      () =>
        apiRequest('/hubs', {
          method: 'POST',
          token,
          body: JSON.stringify(hubForm),
        }),
      'Hub created successfully.',
    )

    setHubForm({ name: '', address: '', county: '', description: '' })
  }

  async function createEquipment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!selectedHubId) return

    await runAction(
      () =>
        apiRequest(`/equipment/hubs/${selectedHubId}`, {
          method: 'POST',
          token,
          body: JSON.stringify({
            name: equipmentForm.name,
            category: equipmentForm.category,
            powerWatts: Number(equipmentForm.powerWatts),
            capacityWh: equipmentForm.capacityWh
              ? Number(equipmentForm.capacityWh)
              : undefined,
            quantity: Number(equipmentForm.quantity),
            description: equipmentForm.description || undefined,
          }),
        }),
      'Equipment added successfully.',
    )

    setEquipmentForm({
      name: '',
      category: '',
      powerWatts: '',
      capacityWh: '',
      quantity: '1',
      description: '',
    })
  }

  async function updateCapacity(event: FormEvent<HTMLFormElement>, bayId: string) {
    event.preventDefault()

    await runAction(
      () =>
        apiRequest(`/equipment/bays/${bayId}/capacity`, {
          method: 'PATCH',
          token,
          body: JSON.stringify({
            availableCapacityWh: Number(capacityValues[bayId]),
          }),
        }),
      'Bay capacity updated.',
    )
  }

  async function createTariff(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!selectedHubId) return

    await runAction(
      () =>
        apiRequest(`/tariffs/hubs/${selectedHubId}`, {
          method: 'POST',
          token,
          body: JSON.stringify({
            name: tariffForm.name,
            pricePerKwh: Number(tariffForm.pricePerKwh),
            serviceFee: Number(tariffForm.serviceFee),
          }),
        }),
      'Tariff created successfully.',
    )

    setTariffForm({ name: '', pricePerKwh: '', serviceFee: '0' })
  }

  async function updateBooking(id: string, status: string) {
    await runAction(
      () =>
        apiRequest(`/bookings/${id}/status`, {
          method: 'PATCH',
          token,
          body: JSON.stringify({ status }),
        }),
      `Booking ${status.toLowerCase()}.`,
    )
  }

  async function approveLoan(id: string) {
    if (!dueAt || Number(dailyRate) < 1) {
      setError('Enter a daily rate and due date before approving this loan.')
      return
    }

    await runAction(
      () =>
        apiRequest(`/battery-loans/${id}/approve`, {
          method: 'PATCH',
          token,
          body: JSON.stringify({
            dailyRate: Number(dailyRate),
            dueAt: new Date(dueAt).toISOString(),
          }),
        }),
      'Battery loan approved.',
    )
  }

  async function loanAction(id: string, action: 'reject' | 'activate' | 'return') {
    const messages = {
      reject: 'Battery loan rejected.',
      activate: 'Battery loan activated.',
      return: 'Battery returned and overdue fee calculated.',
    }

    await runAction(
      () =>
        apiRequest(`/battery-loans/${id}/${action}`, {
          method: 'PATCH',
          token,
        }),
      messages[action],
    )
  }

  if (loading) {
    return <div className="page-loading">Loading operator dashboard...</div>
  }

  return (
    <main className="operator-page">
      <header className="operator-header">
        <div>
          <span className="operator-eyebrow">JUACONNECT OPERATIONS</span>
          <h1>Operator Dashboard</h1>
          <p>Manage your energy hubs, equipment, bookings and battery loans.</p>
        </div>

        <button
          className="operator-refresh"
          onClick={() => void loadDashboard()}
          disabled={saving}
        >
          Refresh data
        </button>
      </header>

      {error && <div className="operator-alert operator-error">{error}</div>}
      {message && <div className="operator-alert operator-success">{message}</div>}

      <nav className="operator-tabs">
        {([
  ['overview', 'Overview'],
  ['hubs', 'Hubs & equipment'],
  ['bookings', 'Bookings'],
  ['loans', 'Battery loans'],
  ['calendar', 'Weekly Calendar'],
] as [Tab, string][]).map(([value, label]) => (
          <button
            key={value}
            className={tab === value ? 'operator-tab active' : 'operator-tab'}
            onClick={() => setTab(value)}
          >
            {label}
          </button>
        ))}
      </nav>

      {tab === 'overview' && (
        <section className="operator-section">
          <div className="operator-stats">
            <article className="operator-stat">
              <span>My hubs</span>
              <strong>{hubs.length}</strong>
            </article>
            <article className="operator-stat">
              <span>Total bookings</span>
              <strong>{bookings.length}</strong>
            </article>
            <article className="operator-stat">
              <span>Pending bookings</span>
              <strong>{bookings.filter((b) => b.status === 'PENDING').length}</strong>
            </article>
            <article className="operator-stat">
              <span>Pending loans</span>
              <strong>{loans.filter((l) => l.status === 'REQUESTED').length}</strong>
            </article>
          </div>

          <div className="operator-panel">
            <h2>Your energy hubs</h2>
            {hubs.length === 0 ? (
              <p>You haven't registered an energy hub yet. Add your first hub under Hubs & equipment.</p>
            ) : (
              <div className="operator-list">
                {hubs.map((hub) => (
                  <article className="operator-list-item" key={hub.id}>
                    <div>
                      <strong>{hub.name}</strong>
                      <p>{hub.address}, {hub.county}</p>
                    </div>
                    <span className={hub.isActive ? 'operator-status good' : 'operator-status'}>
                      {hub.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {tab === 'hubs' && (
        <section className="operator-section">
          <div className="operator-panel">
            <h2>Register a new hub</h2>
            <form className="operator-form" onSubmit={createHub}>
              <label>
                Hub name
                <input required value={hubForm.name} onChange={(e) => setHubForm({ ...hubForm, name: e.target.value })} />
              </label>
              <label>
                Address
                <input required value={hubForm.address} onChange={(e) => setHubForm({ ...hubForm, address: e.target.value })} />
              </label>
              <label>
                County
                <input required value={hubForm.county} onChange={(e) => setHubForm({ ...hubForm, county: e.target.value })} />
              </label>
              <label>
                Description
                <textarea value={hubForm.description} onChange={(e) => setHubForm({ ...hubForm, description: e.target.value })} />
              </label>
              <button className="operator-primary" disabled={saving}>Create hub</button>
            </form>
          </div>

          <div className="operator-panel">
            <h2>Manage hub equipment and tariffs</h2>

            {hubs.length === 0 ? (
              <p>Create a hub before adding equipment or tariffs.</p>
            ) : (
              <>
                <label className="operator-select-label">
                  Select hub
                  <select value={selectedHubId} onChange={(e) => setSelectedHubId(e.target.value)}>
                    {hubs.map((hub) => (
                      <option value={hub.id} key={hub.id}>{hub.name}</option>
                    ))}
                  </select>
                </label>

                <h3>Equipment</h3>
                <form className="operator-form" onSubmit={createEquipment}>
                  <label>Equipment name
                    <input required value={equipmentForm.name} onChange={(e) => setEquipmentForm({ ...equipmentForm, name: e.target.value })} />
                  </label>
                  <label>Category
                    <input required placeholder="e.g. SOLAR_WORKSTATION" value={equipmentForm.category} onChange={(e) => setEquipmentForm({ ...equipmentForm, category: e.target.value })} />
                  </label>
                  <label>Power (watts)
                    <input required type="number" min="1" value={equipmentForm.powerWatts} onChange={(e) => setEquipmentForm({ ...equipmentForm, powerWatts: e.target.value })} />
                  </label>
                  <label>Rated capacity (Wh)
                    <input type="number" min="1" value={equipmentForm.capacityWh} onChange={(e) => setEquipmentForm({ ...equipmentForm, capacityWh: e.target.value })} />
                  </label>
                  <label>Quantity / bays
                    <input required type="number" min="1" value={equipmentForm.quantity} onChange={(e) => setEquipmentForm({ ...equipmentForm, quantity: e.target.value })} />
                  </label>
                  <label>Description
                    <input value={equipmentForm.description} onChange={(e) => setEquipmentForm({ ...equipmentForm, description: e.target.value })} />
                  </label>
                  <button className="operator-primary" disabled={saving}>Add equipment</button>
                </form>

                <div className="operator-list">
                  {equipment.map((item) => (
                    <article className="operator-equipment" key={item.id}>
                      <div>
                        <strong>{item.name}</strong>
                        <p>{item.category} · {item.powerWatts} W · {item.status}</p>
                      </div>
                      {(item.bays || []).map((bay) => (
                        <form className="operator-capacity-form" key={bay.id} onSubmit={(e) => void updateCapacity(e, bay.id)}>
                          <span>Bay {bay.bayNumber}</span>
                          <span>{bay.availableCapacityWh} Wh available</span>
                          <input
                            aria-label={`New capacity for bay ${bay.bayNumber}`}
                            type="number"
                            min="0"
                            required
                            value={capacityValues[bay.id] ?? String(bay.availableCapacityWh)}
                            onChange={(e) => setCapacityValues({ ...capacityValues, [bay.id]: e.target.value })}
                          />
                          <button disabled={saving}>Update</button>
                        </form>
                      ))}
                    </article>
                  ))}
                  {equipment.length === 0 && <p>No equipment registered for this hub yet.</p>}
                </div>

                <h3>Tariffs</h3>
                <form className="operator-form" onSubmit={createTariff}>
                  <label>Tariff name
                    <input required value={tariffForm.name} onChange={(e) => setTariffForm({ ...tariffForm, name: e.target.value })} />
                  </label>
                  <label>Price per kWh (KSh)
                    <input required type="number" min="0" step="0.01" value={tariffForm.pricePerKwh} onChange={(e) => setTariffForm({ ...tariffForm, pricePerKwh: e.target.value })} />
                  </label>
                  <label>Service fee (KSh)
                    <input type="number" min="0" step="0.01" value={tariffForm.serviceFee} onChange={(e) => setTariffForm({ ...tariffForm, serviceFee: e.target.value })} />
                  </label>
                  <button className="operator-primary" disabled={saving}>Add tariff</button>
                </form>

                <div className="operator-list">
                  {tariffs.map((tariff) => (
                    <article className="operator-list-item" key={tariff.id}>
                      <div>
                        <strong>{tariff.name}</strong>
                        <p>KSh {tariff.pricePerKwh} / kWh · Service fee KSh {tariff.serviceFee}</p>
                      </div>
                      <span className="operator-status">{tariff.isActive ? 'Active' : 'Inactive'}</span>
                    </article>
                  ))}
                  {tariffs.length === 0 && <p>No tariffs registered for this hub yet.</p>}
                </div>
              </>
            )}
          </div>
        </section>
      )}

      {tab === 'bookings' && (
        <section className="operator-panel">
          <h2>Customer bookings</h2>
          {bookings.length === 0 ? (
            <p>No bookings have been made for your hubs.</p>
          ) : (
            <div className="operator-list">
              {bookings.map((booking) => (
                <article className="operator-record" key={booking.id}>
                  <div>
                    <strong>{booking.user?.fullName || booking.user?.email || 'Customer'}</strong>
                    <p>{booking.equipmentBay?.equipment?.name || 'Equipment'} · Bay {booking.equipmentBay?.bayNumber ?? '—'}</p>
                    <p>{new Date(booking.startTime).toLocaleString()} – {new Date(booking.endTime).toLocaleString()}</p>
                    <p>{booking.energyRequiredWh ?? '—'} Wh · Status: {booking.status}</p>
                  </div>
                  <div className="operator-actions">
                    {booking.status === 'PENDING' && (
                      <>
                        <button onClick={() => void updateBooking(booking.id, 'CONFIRMED')} disabled={saving}>Confirm</button>
                        <button className="operator-danger" onClick={() => void updateBooking(booking.id, 'REJECTED')} disabled={saving}>Reject</button>
                      </>
                    )}
                    {booking.status === 'CONFIRMED' && (
                      <>
                        <button onClick={() => void updateBooking(booking.id, 'ACTIVE')} disabled={saving}>Start session</button>
                        <button className="operator-danger" onClick={() => void updateBooking(booking.id, 'CANCELLED')} disabled={saving}>Cancel</button>
                      </>
                    )}
                    {booking.status === 'ACTIVE' && (
                      <button onClick={() => void updateBooking(booking.id, 'COMPLETED')} disabled={saving}>Complete</button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === 'loans' && (
        <section className="operator-panel">
          <h2>Battery loan requests</h2>
          <div className="operator-loan-settings">
            <label>Daily loan rate (KSh)
              <input type="number" min="1" value={dailyRate} onChange={(e) => setDailyRate(e.target.value)} />
            </label>
            <label>Due date and time
              <input type="datetime-local" value={dueAt} onChange={(e) => setDueAt(e.target.value)} />
            </label>
            <p>Set these values before approving a requested loan.</p>
          </div>

          {loans.length === 0 ? (
            <p>No battery loan requests have been received.</p>
          ) : (
            <div className="operator-list">
              {loans.map((loan) => (
                <article className="operator-record" key={loan.id}>
                  <div>
                    <strong>{loan.user?.fullName || loan.user?.email || 'Customer'}</strong>
                    <p>{loan.hub?.name || 'Hub'} · {loan.hub?.county || ''}</p>
                    <p>Status: {loan.status}</p>
                    {loan.dueAt && <p>Due: {new Date(loan.dueAt).toLocaleString()}</p>}
                    {loan.overdueFee != null && <p>Overdue fee: KSh {loan.overdueFee}</p>}
                  </div>
                  <div className="operator-actions">
                    {loan.status === 'REQUESTED' && (
                      <>
                        <button onClick={() => void approveLoan(loan.id)} disabled={saving}>Approve</button>
                        <button className="operator-danger" onClick={() => void loanAction(loan.id, 'reject')} disabled={saving}>Reject</button>
                      </>
                    )}
                    {loan.status === 'APPROVED' && (
                      <button onClick={() => void loanAction(loan.id, 'activate')} disabled={saving}>Activate loan</button>
                    )}
                    {loan.status === 'ACTIVE' && (
                      <button onClick={() => void loanAction(loan.id, 'return')} disabled={saving}>Record return</button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
      {tab === 'calendar' && (
  <section className="operator-panel operator-calendar">
    <div className="calendar-header">
      <div>
        <h2>Weekly Booking Calendar</h2>
        <p>View equipment bookings across your energy hubs.</p>
      </div>

      <div className="calendar-navigation">
        <button onClick={() => changeCalendarWeek(-1)}>Previous</button>
        <button
  onClick={() => {
    const today = new Date()
    const monday = new Date(today)
    const day = monday.getDay()
    monday.setDate(monday.getDate() - (day === 0 ? 6 : day - 1))
    monday.setHours(0, 0, 0, 0)
    setCalendarWeek(monday)
  }}
>
  Today
</button>
      </div>
    </div>

    <p className="calendar-week-label">
      {calendarWeek.toLocaleDateString('en-KE', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })}
      {' – '}
      {calendarDays[6].toLocaleDateString('en-KE', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })}
    </p>

    {weekBookings.length === 0 ? (
      <p className="calendar-empty">No bookings scheduled for this week.</p>
    ) : null}

    <div className="calendar-grid">
      {calendarDays.map((day) => {
        const dayBookings = weekBookings.filter(
          (booking) =>
            formatDateKey(new Date(booking.startTime)) === formatDateKey(day),
        )

        return (
          <div className="calendar-day" key={formatDateKey(day)}>
            <div className="calendar-day-heading">
              <strong>
                {day.toLocaleDateString('en-KE', { weekday: 'short' })}
              </strong>
              <span>{day.getDate()}</span>
            </div>

            <div className="calendar-day-bookings">
              {dayBookings.map((booking) => (
                <article className="calendar-booking" key={booking.id}>
                  <strong>
                    {new Date(booking.startTime).toLocaleTimeString('en-KE', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </strong>
                  <span>{booking.equipmentBay?.equipment?.name || 'Equipment'}</span>
                  <span>Bay {booking.equipmentBay?.bayNumber ?? '—'}</span>
                  <span className="calendar-booking-status">{booking.status}</span>
                  <small>
                    {booking.user?.fullName || booking.user?.email || 'Customer'}
                  </small>
                </article>
              ))}

              {dayBookings.length === 0 && (
                <span className="calendar-no-bookings">No bookings</span>
              )}
            </div>
          </div>
        )
      })}
    </div>
  </section>
)}
    </main>
  )
}
