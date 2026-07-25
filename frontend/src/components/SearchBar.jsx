import { useState } from 'react'
import { Search, MapPin, Briefcase } from 'lucide-react'

const JOB_TYPES = ['All', 'Full Time', 'Part Time', 'Remote', 'Internship']

/**
 * SearchBar
 * ---------
 * This component does not filter anything itself. It only collects
 * what the user typed/selected and hands it up to the parent page
 * (Jobs.jsx) through onSearch(). The actual filtering happens on
 * the backend, in the database — this keeps search fast and correct
 * even with thousands of jobs, instead of filtering a list already
 * sitting in the browser.
 */
export default function SearchBar({ onSearch, initialValues = {} }) {
  const [title, setTitle] = useState(initialValues.title || '')
  const [location, setLocation] = useState(initialValues.location || '')
  const [type, setType] = useState(initialValues.type || 'All')

  const handleSubmit = (e) => {
    e.preventDefault()
    onSearch({ title, location, type })
  }

  const handleTypeChange = (newType) => {
    setType(newType)
    onSearch({ title, location, type: newType })
  }

  return (
    <form className="search-bar" onSubmit={handleSubmit}>
      <div className="search-bar-row">
        <div className="search-bar-field">
          <Search size={16} className="search-bar-icon" />
          <input
            type="text"
            placeholder="Job title or keyword"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div className="search-bar-field">
          <MapPin size={16} className="search-bar-icon" />
          <input
            type="text"
            placeholder="Location"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
          />
        </div>

        <button type="submit" className="search-bar-submit">
          <Search size={15} />
          Search
        </button>
      </div>

      <div className="search-bar-types">
        {JOB_TYPES.map((t) => (
          <button
            key={t}
            type="button"
            className={'search-bar-type-btn' + (type === t ? ' active' : '')}
            onClick={() => handleTypeChange(t)}
          >
            {t === 'All' && <Briefcase size={13} />}
            {t}
          </button>
        ))}
      </div>
    </form>
  )
}