import { ArrowLeft, ArrowUpRight, GraduationCap, MapPin, Recycle } from 'lucide-react'
import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import { SiteFooter } from '../components/SiteFooter'
import { StateMessage } from '../components/ui/StateMessage'

const sharedLocation = 'https://share.google/yIWUP9ETf5rzoKFkr'

export function AboutPage() {
  const { loading, user } = useAuth()

  if (loading) {
    return <main className="route-loading"><StateMessage kind="loading" message="Checking your ShareHub session." title="Opening our story" /></main>
  }
  if (user) return <Navigate replace to="/" />

  return (
    <div className="about-page">
      <header className="about-header">
        <div className="page-container about-header__inner">
          <Link aria-label="ShareHub home" className="about-brand" to="/">
            <img alt="ShareHub" height="345" src="/assets/sharehub-logo.png" width="522" />
          </Link>
          <Link className="about-home-link" to="/"><ArrowLeft aria-hidden="true" size={16} /> Back to ShareHub</Link>
        </div>
      </header>

      <main>
        <section aria-labelledby="about-title" className="about-intro page-container">
          <div className="about-intro__copy">
            <span className="about-kicker"><Recycle aria-hidden="true" size={16} /> The story behind ShareHub</span>
            <h1 id="about-title">A useful thing should never have to sit unused.</h1>
            <p>ShareHub is a neighbourhood-first rental marketplace built around a simple idea: make it easier for people to share the things they already own.</p>
            <a className="about-map-link" href={sharedLocation} rel="noreferrer" target="_blank">
              <span className="about-map-link__icon"><MapPin aria-hidden="true" size={18} /></span>
              <span><strong>Avalahalli area</strong><small>Open the shared location in Google Maps</small></span>
              <ArrowUpRight aria-hidden="true" className="about-map-link__arrow" size={17} />
            </a>
          </div>
          <figure className="about-portrait">
            <img alt="Portrait of ShareHub founder Thushar K S" height="1448" src="/assets/thushar-ks.jpg" width="1086" />
            <figcaption><span>Founder, ShareHub</span><strong>Thushar K S</strong></figcaption>
          </figure>
        </section>

        <section aria-labelledby="founder-story-title" className="about-story">
          <div className="page-container about-story__grid">
            <div>
              <p className="about-kicker">Why I started ShareHub</p>
              <h2 id="founder-story-title">Sharing can make everyday life a little easier.</h2>
            </div>
            <div className="about-story__body">
              <p>I started ShareHub with a simple thought: useful things often stay unused at home while someone nearby may need them for a short time. Finding and renting those things locally should feel clear, convenient, and affordable.</p>
              <p>ShareHub is my effort to help neighbours connect, share resources, and make more of what we already have. It is being built step by step, with trust, local community, and practical access at its heart.</p>
              <div className="about-education"><span><GraduationCap aria-hidden="true" size={20} /></span><p><strong>Built by a student</strong><small>Third-semester Computer Science and Engineering student at BMSIT College.</small></p></div>
            </div>
          </div>
        </section>

        <section aria-label="ShareHub mission" className="about-values page-container">
          <div><span>01</span><h3>Share locally</h3><p>Make it easier to find useful things in your neighbourhood.</p></div>
          <div><span>02</span><h3>Know what to expect</h3><p>See clear rental charges and security deposits on listings.</p></div>
          <div><span>03</span><h3>Keep things in use</h3><p>Help useful items serve more people over time.</p></div>
        </section>
      </main>

      <SiteFooter />
    </div>
  )
}
