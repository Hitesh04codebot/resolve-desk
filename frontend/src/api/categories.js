// Category listing and admin management API calls.
// Used by TicketCreate, TicketFilters, and Categories admin page.
import client from './client';

export async function fetchCategories(includeInactive = false) {
  const { data } = await client.get('/categories', {
    params: includeInactive ? { includeInactive: 'true' } : {}
  });
  return data.data.categories;
}

export async function createCategory(payload) {
  const { data } = await client.post('/categories', payload);
  return data.data.category;
}

export async function updateCategory(id, payload) {
  const { data } = await client.patch(`/categories/${id}`, payload);
  return data.data.category;
}
