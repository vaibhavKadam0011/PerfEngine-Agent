import React, { useState, useEffect } from 'react';
import Dashboard from '../components/Dashboard.jsx';

function Home() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // PROBLEM 7: Generate 8000 records locally
    const generateData = () => {
      const statuses = ['Active', 'Pending', 'Completed', 'Cancelled'];
      const countries = ['USA', 'UK', 'Canada', 'Australia', 'Germany', 'France', 'Japan'];
      const generated = [];
      for (let i = 1; i <= 8000; i++) {
        generated.push({
          id: i,
          name: `User ${i}`,
          email: `user${i}@example.com`,
          country: countries[i % countries.length],
          revenue: Math.floor(Math.random() * 1000) + 10,
          orders: Math.floor(Math.random() * 20) + 1,
          status: statuses[i % statuses.length]
        });
      }
      return generated;
    };

    // Simulate small network delay to make it realistic
    setTimeout(() => {
      setData(generateData());
      setLoading(false);
    }, 500);
  }, []);

  return (
    <div>
      {loading ? <p>Loading data...</p> : <Dashboard data={data} />}
    </div>
  );
}

export default Home;
