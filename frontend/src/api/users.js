// User management and assignable staff API calls.
// Used by Users admin page and TicketDetail assignment dropdown.
import client from './client';

export async function fetchUsers(params) {
  const { data } = await client.get('/users', { params });
  return { users: data.data.users, meta: data.meta };
}

export async function fetchAgents() {
  const { data } = await client.get('/users/agents');
  return data.data.users;
}

export async function createUser(payload) {
  const { data } = await client.post('/users', payload);
  return data.data.user;
}

export async function updateUser(id, payload) {
  const { data } = await client.patch(`/users/${id}`, payload);
  return data.data.user;
}
