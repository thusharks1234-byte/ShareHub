import { ArrowLeft, CalendarDays, Check, Phone, Send, ChevronUp, Wifi, WifiOff, X, Star } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import { AccountHeader } from '../components/AccountHeader'
import { ConversationList } from '../components/messaging/ConversationList'
import { Button } from '../components/ui/Button'
import { StateMessage } from '../components/ui/StateMessage'
import { decideContactRequest, getMyConversation, getMyConversations, type ConversationView } from '../services/conversations.service'
import { getConversationMessages, markConversationMessagesRead, MESSAGE_PAGE_SIZE, sendMessage, subscribeToConversationMessages, type MessageRecord } from '../services/messages.service'
import { getCurrentPhoneNumber } from '../services/profiles.service'
import { getSupabaseClient } from '../lib/supabase/client'
import {
  cancelRentalRequest,
  decideRentalRequest,
  formatRentalDate,
  getReviewsForRentalRequests,
  getConversationRentalRequests,
  localDateInputValue,
  submitRentalReview,
  subscribeToConversationRentalRequests,
  type RentalRequestRecord,
  type RentalReview,
} from '../services/rental-requests.service'

function upsertMessage(messages: MessageRecord[], incoming: MessageRecord) {
  return [...messages.filter((message) => message.id !== incoming.id), incoming]
    .sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id))
}

function initials(name: string | null | undefined) {
  return (name?.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('') || 'S').toUpperCase()
}

function contactDecisionErrorMessage(cause: unknown) {
  if (cause instanceof Error) return cause.message
  if (cause && typeof cause === 'object' && 'message' in cause && typeof cause.message === 'string') {
    return cause.message
  }
  return 'Your response could not be saved. Check your connection and try again.'
}

export function ConversationPage() {
  const { conversationId = '' } = useParams()
  const { user } = useAuth()
  const [conversation, setConversation] = useState<ConversationView | null>(null)
  const [conversationFor, setConversationFor] = useState('')
  const [sidebarConversations, setSidebarConversations] = useState<ConversationView[]>([])
  const [messages, setMessages] = useState<MessageRecord[]>([])
  const [messagesFor, setMessagesFor] = useState('')
  const [loading, setLoading] = useState(true)
  const [messagesLoading, setMessagesLoading] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [olderError, setOlderError] = useState('')
  const [sendingError, setSendingError] = useState('')
  const [contactActionError, setContactActionError] = useState('')
  const [contactActionBusy, setContactActionBusy] = useState(false)
  const [rentalRequests, setRentalRequests] = useState<RentalRequestRecord[]>([])
  const [rentalRequestsFor, setRentalRequestsFor] = useState('')
  const [rentalRequestError, setRentalRequestError] = useState('')
  const [rentalRequestBusy, setRentalRequestBusy] = useState('')
  const [rentalReviews, setRentalReviews] = useState<RentalReview[]>([])
  const [ratingDrafts, setRatingDrafts] = useState<Record<string, number>>({})
  const [ratingBusy, setRatingBusy] = useState('')
  const [ratingError, setRatingError] = useState('')
  const [contactPhoneCheck, setContactPhoneCheck] = useState<{
    conversationId: string
    status: 'ready' | 'missing' | 'error'
  } | null>(null)
  const [body, setBody] = useState('')
  const [sending, setSending] = useState(false)
  const [total, setTotal] = useState(0)
  const [connection, setConnection] = useState('SUBSCRIBING')
  const scrollRef = useRef<HTMLDivElement>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  const firstLoad = useRef(true)
  const activeConversation = conversationFor === conversationId ? conversation : null
  const routeLoading = loading || conversationFor !== conversationId
  const participant = activeConversation?.otherParticipant
  const participantName = participant?.display_name?.trim() || 'ShareHub member'
  const canLoadOlder = messages.length < total
  const ownerNeedsPhone = Boolean(
    activeConversation &&
    activeConversation.owner_id === user?.id &&
    activeConversation.contact_request_status === 'pending',
  )
  const contactPhoneStatus = contactPhoneCheck?.conversationId === conversationId
    ? contactPhoneCheck.status
    : 'checking'

  const loadRentalRequests = useCallback(async () => {
    if (!conversationId) return
    setRentalRequestError('')
    try {
      const requests = await getConversationRentalRequests(conversationId)
      setRentalRequests(requests)
      setRentalReviews(await getReviewsForRentalRequests(requests.map((request) => request.id)))
      setRentalRequestsFor(conversationId)
    } catch {
      setRentalRequestError('Rental requests could not be loaded. Refresh this conversation to try again.')
    }
  }, [conversationId])

  useEffect(() => {
    if (!activeConversation || !conversationId) return
    let active = true
    const channel = subscribeToConversationRentalRequests(conversationId, () => {
      if (active) void loadRentalRequests()
    })
    void Promise.resolve().then(loadRentalRequests)
    return () => {
      active = false
      void getSupabaseClient().removeChannel(channel)
    }
  }, [activeConversation, conversationId, loadRentalRequests])

  useEffect(() => {
    if (!ownerNeedsPhone) return
    let active = true
    void getCurrentPhoneNumber()
      .then((phoneNumber) => {
        if (active) setContactPhoneCheck({ conversationId, status: phoneNumber ? 'ready' : 'missing' })
      })
      .catch(() => { if (active) setContactPhoneCheck({ conversationId, status: 'error' }) })
    return () => { active = false }
  }, [conversationId, ownerNeedsPhone])

  const loadConversation = useCallback(async () => {
    setLoading(true)
    setLoadError('')
    try {
      const [thread, threads] = await Promise.all([getMyConversation(conversationId), getMyConversations()])
      setConversationFor(conversationId)
      if (!thread) { setConversation(null); setLoadError('This conversation is unavailable or you are not a participant.'); return }
      setConversation(thread)
      setSidebarConversations(threads)
    } catch {
      setConversation(null)
      setConversationFor(conversationId)
      setLoadError('This conversation could not be loaded. Check your connection and try again.')
    } finally { setLoading(false) }
  }, [conversationId])

  useEffect(() => {
    let active = true
    Promise.all([getMyConversation(conversationId), getMyConversations()])
      .then(([thread, threads]) => {
        if (!active) return
        setConversationFor(conversationId)
        setConversation(thread)
        setSidebarConversations(threads)
        if (!thread) setLoadError('This conversation is unavailable or you are not a participant.')
        else setLoadError('')
      })
      .catch(() => { if (active) { setConversation(null); setLoadError('This conversation could not be loaded. Check your connection and try again.') } })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [conversationId])

  useEffect(() => {
    if (!activeConversation || !conversationId) return
    let active = true
    firstLoad.current = true
    const channel = subscribeToConversationMessages(conversationId, (message) => {
      setMessages((current) => upsertMessage(current, message))
      if (message.read_at === null) {
        void getConversationMessages(conversationId, 0, 1).then(({ total: count }) => setTotal(count)).catch(() => undefined)
      }
      if (message.sender_id !== user?.id && message.read_at === null) {
        void markConversationMessagesRead(conversationId).catch(() => undefined)
      }
    }, setConnection)
    Promise.resolve().then(() => {
      if (active) { setMessages([]); setTotal(0) }
      return getConversationMessages(conversationId, 0, MESSAGE_PAGE_SIZE)
    })
      .then(async ({ items, total: count }) => {
        if (!active) return
        setMessages((current) => items.reduce(upsertMessage, current))
        setMessagesFor(conversationId)
        setTotal(count)
        setMessagesLoading(false)
        await markConversationMessagesRead(conversationId).catch(() => undefined)
        if (active) {
          firstLoad.current = false
          requestAnimationFrame(() => bottomRef.current?.scrollIntoView({ block: 'end' }))
        }
      })
      .catch(() => {
        if (!active) return
        setLoadError('Messages could not be loaded. Refresh the conversation to retry.')
        setMessagesLoading(false)
      })
    return () => { active = false; void getSupabaseClient().removeChannel(channel) }
  }, [activeConversation, conversationId, user?.id])

  useEffect(() => {
    if (!firstLoad.current) bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages.length])

  async function loadOlder() {
    if (messagesLoading || !canLoadOlder) return
    const box = scrollRef.current
    const oldHeight = box?.scrollHeight ?? 0
    const oldTop = box?.scrollTop ?? 0
    setMessagesLoading(true)
    setOlderError('')
    try {
      const { items, total: count } = await getConversationMessages(conversationId, messages.length, MESSAGE_PAGE_SIZE)
      setMessages((current) => [...items, ...current.filter((message) => !items.some((older) => older.id === message.id))].sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id)))
      setTotal(count)
      requestAnimationFrame(() => { if (box) box.scrollTop = box.scrollHeight - oldHeight + oldTop })
    } catch { setOlderError('Older messages could not be loaded. Try again.') }
    finally { setMessagesLoading(false) }
  }

  async function handleSend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = body.trim()
    setSendingError('')
    if (!trimmed || trimmed.length > 2000) { setSendingError('Write a message between 1 and 2,000 characters.'); return }
    setSending(true)
    try {
      const message = await sendMessage(conversationId, trimmed)
      setMessages((current) => upsertMessage(current, message))
      void getConversationMessages(conversationId, 0, 1).then(({ total: count }) => setTotal(count)).catch(() => undefined)
      setBody('')
    } catch (cause) { setSendingError(cause instanceof Error ? cause.message : 'Your message could not be sent. Check your connection and retry.') }
    finally { setSending(false) }
  }

  async function handleContactDecision(decision: 'accepted' | 'declined') {
    if (!activeConversation || activeConversation.owner_id !== user?.id) return
    setContactActionBusy(true)
    setContactActionError('')
    try {
      await decideContactRequest(activeConversation.id, decision)
      await loadConversation()
    } catch (cause) {
      setContactActionError(contactDecisionErrorMessage(cause))
    } finally { setContactActionBusy(false) }
  }

  async function handleRentalDecision(requestId: string, decision: 'accepted' | 'declined' | 'cancelled') {
    setRentalRequestBusy(requestId)
    setRentalRequestError('')
    try {
      if (decision === 'cancelled') await cancelRentalRequest(requestId)
      else await decideRentalRequest(requestId, decision)
      await loadRentalRequests()
    } catch (cause) {
      setRentalRequestError(cause instanceof Error ? cause.message : 'Your response could not be saved. Try again.')
    } finally {
      setRentalRequestBusy('')
    }
  }

  async function handleRating(requestId: string) {
    const rating = ratingDrafts[requestId]
    if (!rating) { setRatingError('Choose a star rating first.'); return }
    setRatingBusy(requestId)
    setRatingError('')
    try {
      const review = await submitRentalReview(requestId, rating)
      setRentalReviews((current) => [...current, review])
    } catch (cause) {
      setRatingError(cause instanceof Error ? cause.message : 'Your rating could not be saved. Try again.')
    } finally { setRatingBusy('') }
  }

  const renderedMessages = useMemo(() => messagesFor === conversationId ? messages : [], [conversationId, messages, messagesFor])

  return (
    <div className="account-page">
      <AccountHeader />
      <main className="messaging-page page-container messaging-page--chat">
        <div className="mobile-chat-back"><Link className="listing-back" to="/inbox"><ArrowLeft aria-hidden="true" size={16} /> Back to inbox</Link></div>
        {routeLoading ? <StateMessage kind="loading" message="Loading your private conversation." title="Opening conversation" /> : null}
        {!routeLoading && loadError ? <StateMessage action={<Button onClick={() => void loadConversation()} variant="secondary">Retry</Button>} kind="error" message={loadError} title="Unable to open conversation" /> : null}
        {!routeLoading && !loadError && !activeConversation ? <StateMessage action={<Link className="button" to="/inbox">Back to inbox</Link>} kind="empty" message="Only the owner and renter in a conversation can open it." title="Conversation unavailable" /> : null}
        {activeConversation ? <section aria-label="Messaging" className="messaging-layout messaging-layout--active">
          <aside aria-label="Your conversations" className="messaging-sidebar messaging-sidebar--chat"><ConversationList conversations={sidebarConversations} selectedId={conversationId} userId={user?.id ?? ''} /></aside>
          <section aria-label={`Conversation with ${participantName}`} className="conversation-panel">
            <header className="conversation-panel__header">
              <span className="conversation-panel__avatar" aria-hidden="true">{initials(participantName)}</span>
              <div><span>Chatting with</span><h1>{participantName}</h1><p>{[participant?.locality, participant?.city].filter(Boolean).join(', ') || 'ShareHub member'}</p></div>
              {activeConversation.listing ? <Link aria-label={`View ${activeConversation.listing.title}`} className="conversation-product" to={`/listings/${activeConversation.listing.id}`}>
                {activeConversation.listing.imageUrl ? <img alt="" src={activeConversation.listing.imageUrl} /> : <span aria-hidden="true">Item</span>}<strong>{activeConversation.listing.title}</strong>
              </Link> : <span className="conversation-product"><strong>Listing unavailable</strong></span>}
            </header>
            {activeConversation.contact_request_status === 'pending' && activeConversation.owner_id === user?.id ? (
              <section aria-label="Renter contact request" className="contact-request-card">
                <div>
                  <strong>Share your contact details?</strong>
                  <p>This renter is interested in your item. Your phone number stays private unless you accept.</p>
                  {contactPhoneStatus === 'checking' ? <p className="contact-request-card__phone-note" role="status">Checking your private phone number…</p> : null}
                  {contactPhoneStatus === 'missing' ? <p className="contact-request-card__phone-note" role="status">Add a phone number in your profile before you can agree.</p> : null}
                  {contactPhoneStatus === 'error' ? <p className="contact-request-card__phone-note" role="alert">We could not verify your phone number. Open your profile and try again.</p> : null}
                  <Link className="contact-request-card__profile-link" to="/profile">Add or manage your phone number</Link>
                </div>
                <div className="contact-request-card__actions">
                  <Button disabled={contactActionBusy || contactPhoneStatus !== 'ready'} onClick={() => void handleContactDecision('accepted')}>
                    <Check size={16} />{contactActionBusy ? 'Saving…' : contactPhoneStatus === 'checking' ? 'Checking…' : 'Agree'}
                  </Button>
                  <Button disabled={contactActionBusy} onClick={() => void handleContactDecision('declined')} variant="secondary"><X size={16} />Decline</Button>
                </div>
                {contactActionError ? <p className="auth-alert auth-alert--error" role="alert">{contactActionError}{/phone number/i.test(contactActionError) ? <> <Link to="/profile">Open your profile</Link></> : null}</p> : null}
              </section>
            ) : null}
            {activeConversation.contact_request_status === 'pending' && activeConversation.renter_id === user?.id ? <p className="contact-request-status" role="status">Your interest has been sent. The owner can agree or decline sharing their phone number; you can message them here meanwhile.</p> : null}
            {activeConversation.contact_request_status === 'declined' && activeConversation.renter_id === user?.id ? <p className="contact-request-status" role="status">The owner declined to share their phone number. You can continue messaging here.</p> : null}
            {activeConversation.contact_request_status === 'accepted' && activeConversation.renter_id === user?.id ? <section className="contact-request-card contact-request-card--accepted" aria-label="Owner contact details"><div><strong>Owner agreed to share their contact details</strong><p>{activeConversation.ownerPhone ? <a href={`tel:${activeConversation.ownerPhone}`}><Phone size={16} />{activeConversation.ownerPhone}</a> : 'The owner has not added a phone number to their profile yet.'}</p></div></section> : null}
            {rentalRequestsFor === conversationId && rentalRequests.length ? <section aria-label="Rental requests" className="rental-request-thread">
              <header><div><p className="eyebrow">Rental coordination</p><h2>Rental requests</h2></div><span>{rentalRequests.length}</span></header>
              {rentalRequests.map((request) => {
                const owner = request.owner_id === user?.id
                const busy = rentalRequestBusy === request.id
                return <article className={'rental-request-card rental-request-card--' + request.status} key={request.id}>
                  <div className="rental-request-card__top"><span><CalendarDays size={15} />{request.duration_days} {request.duration_days === 1 ? 'day' : 'days'}</span><strong className={'rental-request-card__status rental-request-card__status--' + request.status}>{request.status}</strong></div>
                  <p className="rental-request-card__dates">{formatRentalDate(request.start_on)} <span>→</span> {formatRentalDate(request.return_on)}</p>
                  <div className="rental-request-card__total"><span>₹{request.daily_rate.toLocaleString('en-IN')} × {request.duration_days} days</span><strong>₹{request.total_rent.toLocaleString('en-IN')}</strong></div>
                  <p className="rental-request-card__note">Estimated rental charge. The listed security deposit is separate; no payment is collected here.</p>
                  {request.status === 'accepted' ? <p className="rental-request-card__accepted" role="status">{owner ? 'You accepted this request.' : 'The owner accepted your request.'} Item unavailable until {formatRentalDate(request.return_on)}.</p> : null}
                  {request.status === 'accepted' && request.return_on <= localDateInputValue() ? (() => {
                    const ownReview = rentalReviews.find((review) => review.rental_request_id === request.id && review.reviewer_id === user?.id)
                    const otherReview = rentalReviews.find((review) => review.rental_request_id === request.id && review.reviewer_id !== user?.id)
                    return <div className="rental-review" aria-label="Post-rental rating">
                      {ownReview ? <p className="rental-review__saved" role="status"><Star aria-hidden="true" fill="currentColor" size={15} />Your rating: {ownReview.rating} out of 5</p> : <>
                        <strong>Rate your rental experience</strong>
                        <div className="rental-review__stars" role="group" aria-label="Choose a rating from 1 to 5 stars">{[1, 2, 3, 4, 5].map((value) => <button aria-label={`${value} ${value === 1 ? 'star' : 'stars'}`} aria-pressed={ratingDrafts[request.id] === value} className={value <= (ratingDrafts[request.id] ?? 0) ? 'rental-review__star rental-review__star--selected' : 'rental-review__star'} key={value} onClick={() => setRatingDrafts((current) => ({ ...current, [request.id]: value }))} type="button"><Star aria-hidden="true" fill={value <= (ratingDrafts[request.id] ?? 0) ? 'currentColor' : 'none'} size={21} /></button>)}</div>
                        <Button disabled={ratingBusy === request.id || !ratingDrafts[request.id]} onClick={() => void handleRating(request.id)}>{ratingBusy === request.id ? 'Saving rating…' : 'Submit rating'}</Button>
                        {ratingError ? <p className="rental-review__error" role="alert">{ratingError}</p> : null}
                      </>}
                      {otherReview ? <p className="rental-review__other"><Star aria-hidden="true" fill="currentColor" size={14} />The other participant rated this rental {otherReview.rating} out of 5.</p> : <p className="rental-review__note">You and the other participant can each leave one rating after the return date.</p>}
                    </div>
                  })() : null}
                  {request.status === 'pending' && owner ? <div className="rental-request-card__actions"><Button disabled={busy} onClick={() => void handleRentalDecision(request.id, 'accepted')}><Check size={16} />{busy ? 'Saving…' : 'Accept request'}</Button><Button disabled={busy} onClick={() => void handleRentalDecision(request.id, 'declined')} variant="secondary"><X size={16} />Decline</Button></div> : null}
                  {request.status === 'pending' && !owner ? <div className="rental-request-card__actions"><span className="rental-request-card__waiting">Waiting for the owner’s response</span><Button disabled={busy} onClick={() => void handleRentalDecision(request.id, 'cancelled')} variant="secondary">{busy ? 'Cancelling…' : 'Cancel request'}</Button></div> : null}
                </article>
              })}
            </section> : null}
            {rentalRequestError ? <p className="auth-alert auth-alert--error rental-request-thread__error" role="alert">{rentalRequestError} <button onClick={() => void loadRentalRequests()} type="button">Try again</button></p> : null}
            <div className="conversation-connection" role="status">{connection === 'SUBSCRIBED' ? <><Wifi size={14} /> Live updates connected</> : <><WifiOff size={14} /> Live updates reconnecting</>}</div>
            <div className="conversation-messages" ref={scrollRef} aria-live="polite" role="log">
              {canLoadOlder ? <div className="conversation-older"><Button disabled={messagesLoading} onClick={() => void loadOlder()} variant="secondary"><ChevronUp size={15} />{messagesLoading ? 'Loading…' : 'Load older messages'}</Button></div> : null}
              {olderError ? <div className="conversation-inline-error" role="alert">{olderError} <button onClick={() => void loadOlder()} type="button">Retry</button></div> : null}
              {(messagesFor !== conversationId || messagesLoading) && renderedMessages.length === 0 ? <div aria-label="Loading messages" className="message-skeletons" role="status"><i /><i /><i /></div> : null}
              {messagesFor === conversationId && !messagesLoading && renderedMessages.length === 0 ? <p className="conversation-messages__empty">Say hello and ask about the item. Messages remain available in your inbox.</p> : null}
              {renderedMessages.map((message) => {
                const own = message.sender_id === user?.id
                return <article className={own ? 'conversation-message conversation-message--own' : 'conversation-message'} key={message.id}><p>{message.body}</p><time dateTime={message.created_at}>{new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit', month: 'short', day: 'numeric' }).format(new Date(message.created_at))}</time></article>
              })}
              <div ref={bottomRef} />
            </div>
            {sendingError ? <p className="auth-alert auth-alert--error conversation-error" role="alert">{sendingError}</p> : null}
            <form className="conversation-compose" onSubmit={handleSend}>
              <label className="sr-only" htmlFor="conversation-message">Your message</label>
              <textarea id="conversation-message" autoComplete="off" maxLength={2000} onChange={(event) => setBody(event.currentTarget.value)} placeholder="Write a message…" rows={2} value={body} />
              <span className="conversation-compose__count" aria-live="polite">{body.length}/2,000</span>
              <Button aria-label="Send message" disabled={sending || !body.trim()} type="submit"><Send aria-hidden="true" size={16} /><span>{sending ? 'Sending…' : 'Send'}</span></Button>
            </form>
            <p className="conversation-panel__note">Coordinate directly about the item. ShareHub does not process bookings or payments.</p>
          </section>
        </section> : null}
      </main>
    </div>
  )
}
