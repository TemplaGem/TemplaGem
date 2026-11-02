import React, { useEffect, useState } from "react"
import { MdClose, MdSearch } from "react-icons/md"

import css from "./SearchField.module.scss"

interface SearchFieldProps {
  value?: string
  onSearch: (query: string) => void
}

export default function SearchField({ value, onSearch }: SearchFieldProps) {
  const [query, setQuery] = useState(value ?? "")

  useEffect(() => {
    if (value !== undefined) {
      setQuery(value)
    }
  }, [value])

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const newQuery = e.target.value
    setQuery(newQuery)
    onSearch(newQuery)
  }

  function handleClear() {
    setQuery("")
    onSearch("")
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Escape" && query) {
      e.preventDefault()
      handleClear()
    }
  }

  return (
    <div className={css.searchFieldContainer}>
      <div className={css.inputWrapper}>
        <MdSearch
          className={css.searchIcon}
          size={16}
          aria-hidden={true}
        />
        <input
          type="text"
          value={query}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          className={css.searchField}
          aria-label="Search prompts"
          placeholder="Search by title, text, or #tag..."
        />
        {query && (
          <button
            type="button"
            className={css.clearBtn}
            onClick={handleClear}
            aria-label="Clear search">
            <MdClose size={15} />
          </button>
        )}
      </div>
    </div>
  )
}
