import React, { useState } from 'react';

import { useSearch } from '../hooks/useSearch';

async function searchCities(query, signal) {
  const response = await fetch(`http://localhost:3001/search?q=${encodeURIComponent(query)}`, { signal });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const data = await response.json();
  return data.results;
}

function SearchBar({ onCityChange }) {
  const [query, setQuery] = useState('');
  const { results, loading, error, search, cancel } = useSearch(searchCities, 300);
  const suggestions = results ?? [];

  const handleSearch = (value) => {
    setQuery(value);
    search(value);
  };

  const handleSelectCity = (city) => {
    setQuery(city);
    cancel();
    onCityChange(city);
  };

  return (
    <div className="search-container" style={{ position: 'relative' }}>
      <input
        type="text"
        className="search-input"
        aria-label="Search for a city"
        placeholder="Search for a city..."
        value={query}
        onChange={(e) => handleSearch(e.target.value)}
      />

      {loading && (
        <div style={{
          position: 'absolute',
          right: '10px',
          top: '50%',
          transform: 'translateY(-50%)',
          color: '#999'
        }}>
          Searching...
        </div>
      )}

      {error && <p role="alert">City search failed. {error}</p>}

      {suggestions.length > 0 && (
        <div style={{
          position: 'absolute',
          top: '100%',
          left: 0,
          right: 0,
          background: 'white',
          border: '1px solid #ddd',
          borderRadius: '8px',
          marginTop: '5px',
          boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
          zIndex: 1000
        }}>
          {suggestions.map((city, index) => (
            <button
              type="button"
              key={city}
              onClick={() => handleSelectCity(city)}
              style={{
                display: 'block',
                width: '100%',
                textAlign: 'left',
                border: 0,
                background: 'white',
                padding: '10px 15px',
                cursor: 'pointer',
                borderBottom: index < suggestions.length - 1 ? '1px solid #eee' : 'none',
                transition: 'background 0.2s'
              }}
              onMouseEnter={(e) => e.target.style.background = '#f5f5f5'}
              onMouseLeave={(e) => e.target.style.background = 'white'}
            >
              {city}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default SearchBar;
