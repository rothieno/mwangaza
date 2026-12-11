import { Search } from 'lucide-react'
import { useState } from 'react'

export default function SearchBar({ initialValue = '', onSearch, compact = false }) {
  const [value, setValue] = useState(initialValue)

  const submit = (event) => {
    event.preventDefault()
    onSearch(value.trim())
  }

  return (
    <form className={`search-bar ${compact ? 'search-bar--compact' : ''}`} onSubmit={submit}>
      <Search size={20} />
      <input
        aria-label="Search opportunities"
        placeholder="Search opportunities, skills or organizations..."
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
      <button className="button button--gold" type="submit">
        Search
      </button>
    </form>
  )
}
