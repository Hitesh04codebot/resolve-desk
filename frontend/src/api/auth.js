// Auth and profile API calls.
// Used by AuthContext and Profile page.
import client from './client';

export async function registerUser(payload) {
  const { data } = await client.post('/auth/register', payload);
  return data.data;
}

export async function loginUser(payload) {
  const { data } = await client.post('/auth/login', payload);
  return data.data;
}

export async function fetchMe() {
  const { data } = await client.get('/auth/me');
  return data.data.user;
}

export async function logoutUser() {
  await client.post('/auth/logout');
}

export async function updateProfile(payload) {
  const { data } = await client.patch('/auth/me', payload);
  return data.data.user;
}

export async function changePassword(payload) {
  const { data } = await client.patch('/auth/change-password', payload);
  return data;
}
