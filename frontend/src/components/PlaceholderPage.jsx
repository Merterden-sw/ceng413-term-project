import { ArrowLeft, Construction } from 'lucide-react'
import { Link } from 'react-router-dom'

function PlaceholderPage({ pageName, description }) {
  return (
    <section className="placeholder-page">
      <div className="placeholder-card">
        <div className="placeholder-icon" aria-hidden="true">
          <Construction size={26} strokeWidth={1.8} />
        </div>
        <span className="eyebrow">COMING SOON</span>
        <h2>{pageName}</h2>
        <p>{description}</p>
        <Link className="button button--secondary" to="/">
          <ArrowLeft size={16} aria-hidden="true" />
          Back to dashboard
        </Link>
      </div>
    </section>
  )
}

export default PlaceholderPage
