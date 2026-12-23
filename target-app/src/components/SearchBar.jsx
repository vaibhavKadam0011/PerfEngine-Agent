import React from 'react';

function SearchBar({ searchTerm, onSearch }) {
  return (
    <div style={{ background: '#fff', padding: '20px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', height: '100%' }}>
      <h3>Filter Records</h3>
      <input 
        type="text" 
        value={searchTerm}
        // PROBLEM 3: Inline event handler
        onChange={(e) => onSearch(e.target.value)}
        placeholder="Search name or email..."
        style={{ width: '100%', padding: '10px', fontSize: '16px', borderRadius: '4px', border: '1px solid #ccc', marginTop: '15px' }}
      />
      <p style={{ marginTop: '10px', color: '#666', fontSize: '14px' }}>Type to filter the large data table.</p>
    </div>
  );
}

export default SearchBar;
