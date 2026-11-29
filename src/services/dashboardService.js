import { fetchAllParallel } from '../utils/asyncPatterns.js';

export async function fetchDashboardData(city) {
  const names = ['weather', 'forecast', 'news', 'alerts'];
  const results = await fetchAllParallel(names.map(name => ({
    name,
    url: `http://localhost:3001/${name}?city=${encodeURIComponent(city)}`,
    options: { timeout: 3000 },
  })));

  const data = {};
  const errors = {};
  for (const [name, result] of Object.entries(results)) {
    if (result.status === 'fulfilled') data[name] = result.value;
    else errors[name] = result.reason.message;
  }

  return { data, errors };
}
