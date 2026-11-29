import React, { useCallback, useEffect, useRef, useState } from 'react';
import WeatherCard from './components/WeatherCard';
import ForecastCard from './components/ForecastCard';
import NewsCard from './components/NewsCard';
import AlertsCard from './components/AlertsCard';
import SearchBar from './components/SearchBar';
import StatusBar from './components/StatusBar';

import { fetchDashboardData } from './services/dashboardService';
import { usePolling } from './hooks/usePolling';

const allLoading = { weather: true, forecast: true, news: true, alerts: true };

function App() {
  const [city, setCity] = useState('San Francisco');
  const [dashboardData, setDashboardData] = useState({});
  const [loading, setLoading] = useState(allLoading);
  const [errors, setErrors] = useState({});
  const latestLoad = useRef(0);

  const fetchAllData = useCallback(async (cityName) => {
    const load = ++latestLoad.current;
    setLoading(allLoading);
    setErrors({});

    const { data, errors } = await fetchDashboardData(cityName);
    if (load !== latestLoad.current) return;

    setDashboardData(data);
    setErrors(errors);
    setLoading({});
  }, []);

  useEffect(() => {
    fetchAllData(city);
    return () => { latestLoad.current++; };
  }, [city, fetchAllData]);

  const { refresh } = usePolling(() => fetchAllData(city), 30000);

  const isAnyLoading = Object.values(loading).some(l => l);

  return (
    <div className="container">
      <header className="header">
        <h1>Weather Dashboard</h1>
        <p>Advanced Async Patterns Demo</p>
      </header>

      <StatusBar
        loading={loading}
        errors={errors}
        lastUpdate={dashboardData.weather?.timestamp}
      />

      <div className="search-section">
        <SearchBar onCityChange={setCity} />
        <button
          className="btn"
          onClick={refresh}
          disabled={isAnyLoading}
        >
          {isAnyLoading ? 'Refreshing...' : 'Refresh All'}
        </button>
      </div>

      <div className="dashboard-grid">
        <WeatherCard
          data={dashboardData.weather}
          loading={loading.weather}
          error={errors.weather}
        />
        <ForecastCard
          data={dashboardData.forecast}
          loading={loading.forecast}
          error={errors.forecast}
        />
        <NewsCard
          data={dashboardData.news}
          loading={loading.news}
          error={errors.news}
        />
        <AlertsCard
          data={dashboardData.alerts}
          loading={loading.alerts}
          error={errors.alerts}
        />
      </div>

    </div>
  );
}

export default App;
