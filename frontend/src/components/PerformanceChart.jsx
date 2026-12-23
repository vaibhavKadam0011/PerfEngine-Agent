import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

export function PerformanceChart({ baseline, current }) {
  if (!baseline || Object.keys(baseline).length === 0) {
    return null;
  }

  const data = [];

  if (current && current.success === false) {
    return (
      <div style={styles.container}>
        <h3 style={styles.header}>PERFORMANCE CHART</h3>
        <div style={{ color: '#ccc', fontSize: '13px', fontStyle: 'italic' }}>No benchmark data</div>
      </div>
    );
  }

  const addMetric = (name, key) => {
    if (baseline.median && baseline.median[key] !== undefined && baseline.median[key] !== null) {
      const bVal = Math.round(baseline.median[key]);
      let cVal = bVal;
      if (current && current.median && current.median[key] !== undefined && current.median[key] !== null) {
        cVal = Math.round(current.median[key]);
      }
      data.push({ name, Baseline: bVal, Current: cVal });
    }
  };

  addMetric('Load', 'loadTime');
  addMetric('FCP', 'fcp');
  addMetric('LCP', 'lcp');
  addMetric('JS Exec', 'scriptDuration');
  addMetric('Task', 'taskDuration');

  if (data.length === 0) return null;

  return (
    <div style={styles.container}>
      <h3 style={styles.header}>PERFORMANCE CHART</h3>
      <div style={{ width: '100%', height: 300 }}>
        <ResponsiveContainer>
          <BarChart data={data} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#333" />
            <XAxis dataKey="name" stroke="#888" />
            <YAxis stroke="#888" />
            <Tooltip contentStyle={{ backgroundColor: '#222', borderColor: '#444' }} />
            <Legend />
            <Bar dataKey="Baseline" fill="#8884d8" />
            <Bar dataKey="Current" fill="#82ca9d" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

const styles = {
  container: { border: '1px solid #333', padding: '16px', borderRadius: '4px', marginBottom: '16px', backgroundColor: '#1e1e1e' },
  header: { margin: '0 0 16px 0', fontSize: '14px', color: '#888', letterSpacing: '1px' }
};
