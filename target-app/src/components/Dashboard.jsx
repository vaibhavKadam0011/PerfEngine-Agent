import React, { useState } from 'react';
import Statistics from './Statistics.jsx';
import SearchBar from './SearchBar.jsx';
import DataTable from './DataTable.jsx';
import Chart from './Chart.jsx';
import { calculateStatistics } from '../utils/expensiveCalculations.js';

function Dashboard({ data }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedId, setSelectedId] = useState(null);

  // PROBLEM 1 & 6: Expensive calculation during render, not memoized
  const stats = calculateStatistics(data);

  // PROBLEM 5: Expensive filtering directly in render, not memoized
  const filteredData = data.filter(item => 
    item.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    item.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // PROBLEM 4: Passing new object to child component on every render
  const statsConfig = {
    theme: 'light',
    showIcons: true
  };

  const handleSelect = (id) => {
    setSelectedId(id);
  };

  return (
    <div className="dashboard">
      <div className="controls" style={{ marginBottom: '20px' }}>
         <button onClick={() => setSearchTerm('')} style={{ padding: '8px 16px', cursor: 'pointer' }}>Clear Search</button>
         <span style={{ marginLeft: '10px' }}>Selected ID: {selectedId || 'None'}</span>
      </div>

      <Statistics stats={stats} config={statsConfig} />
      
      <div style={{ display: 'flex', gap: '20px', marginTop: '20px' }}>
        <div style={{ flex: '1' }}>
          <Chart data={filteredData} />
        </div>
        <div style={{ flex: '1' }}>
          <SearchBar searchTerm={searchTerm} onSearch={(val) => setSearchTerm(val)} />
        </div>
      </div>

      <div style={{ marginTop: '20px' }}>
        <DataTable data={filteredData} onSelect={handleSelect} selectedId={selectedId} />
      </div>
    </div>
  );
}

export default Dashboard;
