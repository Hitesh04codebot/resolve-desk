// Dashboard statistics API call.
// Used by Dashboard page.
import client from './client';

export async function fetchDashboardStats() {
  const { data } = await client.get('/dashboard/stats');
  return data.data.stats;
}
