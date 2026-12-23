import React from 'react';

// PROBLEM 4: This component receives `config` object which is new on every render.
function Statistics({ stats, config }) {
  const cardStyle = {
    background: config.theme === 'light' ? '#fff' : '#333',
    padding: '20px',
    borderRadius: '8px',
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
    flex: 1,
    textAlign: 'center'
  };

  return (
    <div style={{ display: 'flex', gap: '20px' }}>
      <div style={cardStyle}>
        <h3>Total Users</h3>
        <p style={{ fontSize: '24px', fontWeight: 'bold', margin: '10px 0' }}>{stats.totalUsers}</p>
      </div>
      <div style={cardStyle}>
        <h3>Revenue</h3>
        <p style={{ fontSize: '24px', fontWeight: 'bold', margin: '10px 0' }}>${stats.totalRevenue.toLocaleString()}</p>
      </div>
      <div style={cardStyle}>
        <h3>Orders</h3>
        <p style={{ fontSize: '24px', fontWeight: 'bold', margin: '10px 0' }}>{stats.totalOrders}</p>
      </div>
      <div style={cardStyle}>
        <h3>Conversion Rate</h3>
        <p style={{ fontSize: '24px', fontWeight: 'bold', margin: '10px 0' }}>{stats.conversionRate}</p>
      </div>
    </div>
  );
}

export default Statistics;
