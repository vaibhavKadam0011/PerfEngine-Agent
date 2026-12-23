import React, { useMemo, useRef, useEffect, useCallback } from 'react';

function Chart({ data }) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);

  const countryCounts = useMemo(() => {
    return data.reduce((acc, curr) => {
      acc[curr.country] = (acc[curr.country] || 0) + 1;
      return acc;
    }, {});
  }, [data]);

  const maxCount = useMemo(() => {
    return Math.max(...Object.values(countryCounts), 1);
  }, [countryCounts]);

  const entries = useMemo(() => Object.entries(countryCounts), [countryCounts]);

  const drawChart = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = container.getBoundingClientRect();
    const width = rect.width;
    const height = 150;

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    const gap = 10;
    const barCount = entries.length;
    if (barCount === 0) return;

    const totalGap = gap * (barCount - 1);
    const barWidth = (width - totalGap) / barCount;

    ctx.fillStyle = '#3498db';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';

    entries.forEach(([country, count], index) => {
      const heightPct = (count / maxCount) * 100;
      const barHeight = (heightPct / 100) * height;
      const x = index * (barWidth + gap);
      const y = height - barHeight;

      ctx.beginPath();
      const radius = 4;
      ctx.moveTo(x, y + radius);
      ctx.arcTo(x, y, x + radius, y, radius);
      ctx.arcTo(x + barWidth, y, x + barWidth, y + radius, radius);
      ctx.lineTo(x + barWidth, height);
      ctx.lineTo(x, height);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#000';
      ctx.fillText(country.substring(0, 3), x + barWidth / 2, height + 5);
      ctx.fillStyle = '#3498db';
    });
  }, [entries, maxCount]);

  useEffect(() => {
    drawChart();
    const observer = new ResizeObserver(() => {
      drawChart();
    });
    if (containerRef.current) {
      observer.observe(containerRef.current);
    }
    return () => observer.disconnect();
  }, [drawChart]);

  return (
    <div style={{ background: '#fff', padding: '20px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
      <h3>Users by Country</h3>
      <div ref={containerRef} style={{ height: '150px', marginTop: '20px', position: 'relative' }}>
        <canvas ref={canvasRef} style={{ display: 'block' }} />
      </div>
    </div>
  );
}

export default Chart;