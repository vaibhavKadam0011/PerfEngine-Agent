import React from 'react';

// PROBLEM 2: Rendering thousands of rows directly without virtualization
function DataTable({ data, onSelect, selectedId }) {
  return (
    <div style={{ background: '#fff', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', overflow: 'hidden' }}>
      <div style={{ padding: '20px', borderBottom: '1px solid #eee' }}>
        <h3>Data Records ({data.length})</h3>
      </div>
      
      <div style={{ maxHeight: '600px', overflowY: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead style={{ background: '#f8f9fa', position: 'sticky', top: 0, zIndex: 1 }}>
            <tr>
              <th style={{ padding: '12px', borderBottom: '2px solid #ddd' }}>ID</th>
              <th style={{ padding: '12px', borderBottom: '2px solid #ddd' }}>Name</th>
              <th style={{ padding: '12px', borderBottom: '2px solid #ddd' }}>Email</th>
              <th style={{ padding: '12px', borderBottom: '2px solid #ddd' }}>Country</th>
              <th style={{ padding: '12px', borderBottom: '2px solid #ddd' }}>Revenue</th>
              <th style={{ padding: '12px', borderBottom: '2px solid #ddd' }}>Orders</th>
              <th style={{ padding: '12px', borderBottom: '2px solid #ddd' }}>Status</th>
              <th style={{ padding: '12px', borderBottom: '2px solid #ddd' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {data.map(row => (
              <tr 
                key={row.id} 
                style={{ 
                  borderBottom: '1px solid #eee',
                  background: selectedId === row.id ? '#e3f2fd' : 'transparent'
                }}
              >
                <td style={{ padding: '12px' }}>{row.id}</td>
                <td style={{ padding: '12px' }}>{row.name}</td>
                <td style={{ padding: '12px' }}>{row.email}</td>
                <td style={{ padding: '12px' }}>{row.country}</td>
                <td style={{ padding: '12px' }}>${row.revenue}</td>
                <td style={{ padding: '12px' }}>{row.orders}</td>
                <td style={{ padding: '12px' }}>
                  <span style={{ 
                    padding: '4px 8px', 
                    borderRadius: '4px',
                    fontSize: '12px',
                    background: row.status === 'Active' ? '#e8f5e9' : '#f5f5f5',
                    color: row.status === 'Active' ? '#2e7d32' : '#666'
                  }}>
                    {row.status}
                  </span>
                </td>
                <td style={{ padding: '12px' }}>
                  {/* PROBLEM 3: Inline event handler in a large list */}
                  <button 
                    onClick={() => onSelect(row.id)}
                    style={{ padding: '6px 12px', cursor: 'pointer', background: '#fff', border: '1px solid #ccc', borderRadius: '4px' }}
                  >
                    Select
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default DataTable;
