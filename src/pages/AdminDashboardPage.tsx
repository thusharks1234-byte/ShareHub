import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { ArrowUpRight, Check, CircleAlert, LogOut, RefreshCw, ShieldCheck, Trash2 } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import { Button } from '../components/ui/Button'
import { StateMessage } from '../components/ui/StateMessage'
import { useToast } from '../components/ui/ToastContext'
import { getSupabaseClient } from '../lib/supabase/client'
import { deleteAdminCategory, deleteAdminListing, getAdminCategories, getAdminListings, getAdminRentalRequests, saveAdminCategory, setAdminListingStatus, type AdminListing, type AdminRentalRequest } from '../services/admin.service'
import { formatRentalDate } from '../services/rental-requests.service'
import type { Tables } from '../types/database.types'

type Category = Tables<'categories'>
const currency = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 })

export function AdminDashboardPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { notify } = useToast()
  const [listings, setListings] = useState<AdminListing[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [rentalRequests, setRentalRequests] = useState<AdminRentalRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState('')
  const [categoryName, setCategoryName] = useState('')
  const [categorySlug, setCategorySlug] = useState('')
  const [categoryDescription, setCategoryDescription] = useState('')
  const [editingCategory, setEditingCategory] = useState<Category | null>(null)
  const [savingCategory, setSavingCategory] = useState(false)

  const refresh = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [listingRows, categoryRows, rentalRows] = await Promise.all([getAdminListings(), getAdminCategories(), getAdminRentalRequests()])
      setListings(listingRows)
      setCategories(categoryRows)
      setRentalRequests(rentalRows)
    } catch {
      setError('ShareHub admin data could not be loaded. Confirm the admin migration is applied and Storage access is configured.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    void (async () => {
      try {
        const [listingRows, categoryRows, rentalRows] = await Promise.all([getAdminListings(), getAdminCategories(), getAdminRentalRequests()])
        if (active) { setListings(listingRows); setCategories(categoryRows); setRentalRequests(rentalRows) }
      } catch {
        if (active) setError('ShareHub admin data could not be loaded. Confirm the admin migration is applied and Storage access is configured.')
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => { active = false }
  }, [])

  async function changeStatus(listing: AdminListing) {
    const next = listing.status === 'active' ? 'paused' : 'active'
    if (!window.confirm(`${next === 'paused' ? 'Pause' : 'Reactivate'} “${listing.title}”?`)) return
    setBusyId(listing.id)
    try {
      await setAdminListingStatus(listing.id, next)
      notify(next === 'paused' ? 'Listing paused.' : 'Listing reactivated.', 'success')
      await refresh()
    } catch (cause) {
      notify(cause instanceof Error ? cause.message : 'The listing status could not be changed.')
    } finally { setBusyId('') }
  }

  async function removeListing(listing: AdminListing) {
    if (!window.confirm(`Permanently delete “${listing.title}” and its listing photos? This cannot be undone.`)) return
    setBusyId(listing.id)
    try {
      await deleteAdminListing(listing.id)
      notify('Listing and its photos deleted.', 'success')
      await refresh()
    } catch (cause) {
      notify(cause instanceof Error ? cause.message : 'The listing could not be deleted.')
    } finally { setBusyId('') }
  }

  function beginEdit(category: Category) {
    setEditingCategory(category)
    setCategoryName(category.name)
    setCategorySlug(category.slug)
    setCategoryDescription(category.description ?? '')
  }

  function resetCategoryForm() {
    setEditingCategory(null)
    setCategoryName('')
    setCategorySlug('')
    setCategoryDescription('')
  }

  async function submitCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = categoryName.trim()
    const slug = categorySlug.trim().toLowerCase()
    if (!name || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      notify('Enter a category name and a slug using lowercase letters, numbers, and hyphens.')
      return
    }
    setSavingCategory(true)
    try {
      await saveAdminCategory({ name, slug, description: categoryDescription.trim() || null, icon: editingCategory?.icon ?? null }, editingCategory?.id)
      notify(editingCategory ? 'Category updated.' : 'Category added.', 'success')
      resetCategoryForm()
      await refresh()
    } catch (cause) {
      notify(cause instanceof Error ? cause.message : 'The category could not be saved.')
    } finally { setSavingCategory(false) }
  }

  async function removeCategory(category: Category) {
    if (!window.confirm(`Delete the “${category.name}” category? Categories used by listings cannot be removed.`)) return
    try {
      await deleteAdminCategory(category.id)
      notify('Category removed.', 'success')
      await refresh()
    } catch (cause) {
      notify(cause instanceof Error ? 'This category is still used by a listing and cannot be removed.' : 'The category could not be removed.')
    }
  }

  async function signOut() {
    try {
      await getSupabaseClient().auth.signOut()
      navigate('/admin/login', { replace: true })
    } catch { notify('Could not sign out. Please try again.') }
  }

  const active = listings.filter((listing) => listing.status === 'active').length
  const paused = listings.filter((listing) => listing.status === 'paused').length

  return (
    <main className="admin-page">
      <header className="admin-topbar">
        <Link className="admin-brand" to="/"><img alt="ShareHub" height="345" src="/assets/sharehub-logo.png" width="522" /><span>Administration</span></Link>
        <div className="admin-topbar__account"><span>{user?.email}</span><Button onClick={signOut} variant="secondary"><LogOut aria-hidden="true" size={16} /> Sign out</Button></div>
      </header>
      <div className="admin-main">
        <section className="admin-welcome">
          <div><p className="eyebrow"><ShieldCheck aria-hidden="true" size={15} /> ShareHub control centre</p><h1>Marketplace administration</h1><p>Manage listing visibility and keep category information useful and current.</p></div>
          <Button onClick={() => void refresh()} variant="secondary"><RefreshCw aria-hidden="true" size={16} /> Refresh data</Button>
        </section>

        <section aria-label="Marketplace summary" className="admin-metrics">
          <article><span>All listings</span><strong>{loading ? '—' : listings.length}</strong></article>
          <article><span>Active listings</span><strong>{loading ? '—' : active}</strong></article>
          <article><span>Paused listings</span><strong>{loading ? '—' : paused}</strong></article>
          <article><span>Categories</span><strong>{loading ? '—' : categories.length}</strong></article>
        </section>

        {error ? <div className="admin-error" role="alert"><CircleAlert aria-hidden="true" size={18} />{error}</div> : null}

        <section aria-labelledby="admin-listings-title" className="admin-panel">
          <div className="admin-panel__heading"><div><h2 id="admin-listings-title">Marketplace listings</h2><p>Review listing status and hide or restore items in the marketplace.</p></div><span>{listings.length} records</span></div>
          {loading ? <StateMessage kind="loading" message="Retrieving listings from Supabase." title="Loading marketplace" /> : null}
          {!loading && !error && listings.length === 0 ? <StateMessage kind="empty" message="Listings will appear here after members publish them." title="No listings yet" /> : null}
          {!loading && !error && listings.length > 0 ? (
            <div className="admin-listings">
              {listings.map((listing) => (
                <article className="admin-listing" key={listing.id}>
                  {listing.imageUrl ? <img alt="" className="admin-listing__image" loading="lazy" src={listing.imageUrl} /> : <div className="admin-listing__image admin-listing__image--empty">No image</div>}
                  <div className="admin-listing__details"><span className={'listing-status listing-status--' + listing.status}>{listing.status}</span><h3>{listing.title}</h3><p>{listing.category?.name ?? 'Category unavailable'} · {listing.locality}, {listing.city}</p><strong>₹{currency.format(listing.rent_per_day)} / day <small>· ₹{currency.format(listing.security_deposit)} deposit</small></strong></div>
                  <div className="admin-listing__actions"><Link aria-label={'View ' + listing.title} className="admin-view-link" to={'/listings/' + listing.id}><ArrowUpRight aria-hidden="true" size={16} /> View</Link>{listing.status === 'active' || listing.status === 'paused' ? <Button disabled={busyId === listing.id} onClick={() => void changeStatus(listing)} variant={listing.status === 'active' ? 'secondary' : 'primary'}>{busyId === listing.id ? 'Saving…' : listing.status === 'active' ? 'Pause' : 'Reactivate'}</Button> : <span className="admin-draft-note">Drafts stay private</span>}<Button aria-label={'Delete ' + listing.title} disabled={busyId === listing.id} onClick={() => void removeListing(listing)} variant="quiet"><Trash2 aria-hidden="true" size={16} /><span className="admin-delete-label">Delete</span></Button></div>
                </article>
              ))}
            </div>
          ) : null}
        </section>

        <section aria-labelledby="admin-rentals-title" className="admin-panel">
          <div className="admin-panel__heading"><div><h2 id="admin-rentals-title">Rental requests and schedule</h2><p>Accepted requests show who is renting each item and the agreed rental dates.</p></div><span>{rentalRequests.filter((request) => request.status === 'accepted').length} accepted</span></div>
          {loading ? <StateMessage kind="loading" message="Retrieving rental requests from Supabase." title="Loading rental schedule" /> : null}
          {!loading && !error && rentalRequests.length === 0 ? <StateMessage kind="empty" message="Owner-approved rental requests will appear here with the renter and dates." title="No rental requests yet" /> : null}
          {!loading && !error && rentalRequests.length > 0 ? <div className="admin-rental-list">{rentalRequests.map((request) => <article className="admin-rental-row" key={request.id}>
            <div className="admin-rental-row__main"><span className={'listing-status listing-status--' + request.status}>{request.status}</span><h3>{request.listingTitle}</h3><p>Renter: <strong>{request.renterName}</strong></p></div>
            <div className="admin-rental-row__dates"><span>Rental period</span><strong>{formatRentalDate(request.start_on)} – {request.return_on ? formatRentalDate(request.return_on) : 'Date unavailable'}</strong><small>{request.duration_days} {request.duration_days === 1 ? 'day' : 'days'}</small></div>
            <div className="admin-rental-row__price"><span>Listed rent total</span><strong>₹{currency.format(request.total_rent ?? request.daily_rate * request.duration_days)}</strong><small>₹{currency.format(request.daily_rate)} / day</small></div>
          </article>)}</div> : null}
        </section>

        <section aria-labelledby="admin-categories-title" className="admin-panel admin-category-panel">
          <div className="admin-panel__heading"><div><h2 id="admin-categories-title">Marketplace categories</h2><p>Maintain category labels used for browsing and listing items.</p></div><span>{categories.length} categories</span></div>
          <form className="admin-category-form" onSubmit={submitCategory}>
            <label>Category name<input maxLength={80} onChange={(event) => { const next = event.currentTarget.value; setCategoryName(next); if (!editingCategory) setCategorySlug(next.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')) }} placeholder="e.g. Musical Instruments" required value={categoryName} /></label>
            <label>URL slug<input maxLength={100} onChange={(event) => setCategorySlug(event.currentTarget.value)} pattern="[a-z0-9]+(-[a-z0-9]+)*" required value={categorySlug} /></label>
            <label className="admin-category-form__wide">Description<input maxLength={200} onChange={(event) => setCategoryDescription(event.currentTarget.value)} value={categoryDescription} /></label>
            <div className="admin-category-form__actions"><Button disabled={savingCategory} type="submit"><Check aria-hidden="true" size={16} />{savingCategory ? 'Saving…' : editingCategory ? 'Save changes' : 'Add category'}</Button>{editingCategory ? <Button onClick={resetCategoryForm} type="button" variant="secondary">Cancel</Button> : null}</div>
          </form>
          <div className="admin-category-list">{categories.map((category) => <article key={category.id}><div><strong>{category.name}</strong><span>/{category.slug}</span>{category.description ? <p>{category.description}</p> : null}</div><div><Button onClick={() => beginEdit(category)} variant="secondary">Edit</Button><Button aria-label={'Delete ' + category.name} onClick={() => void removeCategory(category)} variant="quiet"><Trash2 aria-hidden="true" size={17} /></Button></div></article>)}</div>
        </section>
        <p className="admin-privacy-note">Admin access manages listings and categories. Member passwords and private conversations remain protected by Supabase Auth and row-level security.</p>
      </div>
    </main>
  )
}
