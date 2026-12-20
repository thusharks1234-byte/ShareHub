import { CalendarDays, CheckCircle2, CircleDollarSign, Clock3 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import type { ListingWithOwner } from '../services/listing-management.service'
import {
  calculateRentalTotal,
  createRentalRequest,
  isDateRangeAvailable,
  localDateInputValue,
} from '../services/rental-requests.service'
import { getOrCreateConversation } from '../services/conversations.service'
import { Button } from './ui/Button'

const inr = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 })

interface RentalRequestFormProps {
  listing: ListingWithOwner
}

export function RentalRequestForm({ listing }: RentalRequestFormProps) {
  const navigate = useNavigate()
  const [startOn, setStartOn] = useState(localDateInputValue())
  const [durationDays, setDurationDays] = useState(1)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const available = isDateRangeAvailable(startOn, durationDays, listing.availability)
  const total = Number.isInteger(durationDays) && durationDays >= 1 && durationDays <= 365
    ? calculateRentalTotal(listing.rent_per_day, durationDays)
    : 0

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!available) {
      setError('Those dates overlap an accepted rental. Choose another date range.')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      const conversation = await getOrCreateConversation(listing.id)
      await createRentalRequest(conversation.id, startOn, durationDays)
      setSubmitted(true)
      navigate(`/inbox/${conversation.id}`)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Your rental request could not be sent. Try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (submitted) {
    return <div className="rental-request-success" role="status"><CheckCircle2 size={18} /> Request sent to the owner.</div>
  }

  return (
    <form aria-label="Request this item for rent" className="rental-request-form" onSubmit={(event) => void submit(event)}>
      <div className="rental-request-form__heading">
        <div><p className="eyebrow">Owner approval required</p><h2>Request this item</h2></div>
        <span aria-hidden="true" className="rental-request-form__icon"><CalendarDays size={19} /></span>
      </div>
      <p className="rental-request-form__intro">Choose when you need it and for how long. The owner can accept or decline in your conversation.</p>
      <div className="rental-request-form__fields">
        <label>
          <span>Rental start date</span>
          <input min={localDateInputValue()} onChange={(event) => setStartOn(event.currentTarget.value)} required type="date" value={startOn} />
        </label>
        <label>
          <span>Number of days</span>
          <input max="365" min="1" onChange={(event) => setDurationDays(Number(event.currentTarget.value))} required type="number" value={durationDays} />
        </label>
      </div>
      {!available ? <p className="rental-request-form__availability" role="status"><Clock3 size={15} /> Those dates overlap an accepted rental. Choose another date range.</p> : null}
      <div className="rental-request-form__quote">
        <div><span>₹{inr.format(listing.rent_per_day)} × {durationDays || 0} {durationDays === 1 ? 'day' : 'days'}</span><strong>₹{inr.format(total)}</strong></div>
        <p><CircleDollarSign size={14} /> Estimated rent only. The ₹{inr.format(listing.security_deposit)} security deposit is shown separately and is not collected here.</p>
      </div>
      {error ? <p className="auth-alert auth-alert--error" role="alert">{error}</p> : null}
      <Button className="rental-request-form__submit" disabled={submitting || !available || !total} type="submit">
        {submitting ? 'Sending request…' : 'Send rental request'}
      </Button>
    </form>
  )
}
