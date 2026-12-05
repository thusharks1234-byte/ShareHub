import { ArrowRight, Check, Handshake, Leaf, LockKeyhole, MapPin, MessageCircle, Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import { SiteFooter } from './SiteFooter'
import { SiteHeader } from './SiteHeader'

const steps = [
  {
    icon: Search,
    title: 'Discover nearby',
    description: 'Sign in to explore real items shared by people in your neighbourhood.',
  },
  {
    icon: MessageCircle,
    title: 'See clear details',
    description: 'Review the actual daily rent, security deposit, and item information.',
  },
  {
    icon: Handshake,
    title: 'Connect directly',
    description: 'Message the owner and coordinate directly with them.',
  },
]

export function GuestMarketplaceLanding() {
  const loginDestination = { from: { pathname: '/', hash: '#listings' } }

  return (
    <div className="guest-page" id="top">
      <SiteHeader onSearch={() => undefined} />

      <main>
        <section aria-labelledby="guest-hero-title" className="guest-hero page-container">
          <div className="guest-hero__copy">
            <span className="guest-hero__eyebrow"><Leaf aria-hidden="true" size={15} /> Share Today • Use Tomorrow • Save Together</span>
            <h1 id="guest-hero-title">Good things are <span>closer.</span></h1>
            <p className="guest-hero__lead">Borrow what you need from people nearby. Share more of what your community already has.</p>
            <div className="guest-hero__actions">
              <Link className="button guest-hero__primary" state={loginDestination} to="/login">Sign in to explore <ArrowRight aria-hidden="true" size={17} /></Link>
              <Link className="guest-hero__secondary" to="/register">Create a free account</Link>
            </div>
            <div className="guest-hero__assurance"><LockKeyhole aria-hidden="true" size={15} /> Listings become available after you sign in.</div>
          </div>

          <figure className="guest-hero__visual">
            <img
              alt="Friends connecting around a phone at a local café"
              fetchPriority="high"
              height="1200"
              src="/assets/sharehub-welcome.jpg"
              width="1800"
            />
            <figcaption>
              <span className="guest-hero__image-label"><MapPin aria-hidden="true" size={15} /> A more connected neighbourhood</span>
              <a href="https://unsplash.com/photos/friends-share-and-enjoy-a-smartphone-together-paOdk3T1-gI" rel="noreferrer" target="_blank">Photo by Vitaly Gariev</a>
            </figcaption>
          </figure>
        </section>

        <section aria-label="ShareHub marketplace benefits" className="guest-benefits page-container">
          <article><span><Search aria-hidden="true" size={19} /></span><div><strong>Real local listings</strong><p>Browse actual items once you’re signed in.</p></div></article>
          <article><span><Check aria-hidden="true" size={19} /></span><div><strong>Clear rental details</strong><p>See rent and deposit together on every item.</p></div></article>
          <article><span><MessageCircle aria-hidden="true" size={19} /></span><div><strong>Talk to the owner</strong><p>Ask questions through your private inbox.</p></div></article>
        </section>

        <section aria-labelledby="guest-how-title" className="guest-how" id="how-it-works">
          <div className="page-container">
            <div className="guest-how__heading">
              <p className="eyebrow">Simple by design</p>
              <h2 className="section-title" id="guest-how-title">Your neighbourhood has more to share.</h2>
              <p className="section-subtitle">Sign in to see real ShareHub items and connect with their owners.</p>
            </div>
            <div className="guest-how__grid">
              {steps.map(({ description, icon: Icon, title }) => (
                <article className="guest-how__card" key={title}>
                  <span className="guest-how__icon"><Icon aria-hidden="true" size={21} /></span>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </article>
              ))}
            </div>
            <div className="guest-how__cta">
              <div><span>ShareHub</span><h2>Make your next useful find nearby.</h2></div>
              <Link className="button" state={loginDestination} to="/login">Sign in to continue <ArrowRight aria-hidden="true" size={16} /></Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  )
}
