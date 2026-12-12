// Ticket, comment, and activity API calls.
// Used by useTickets, TicketCreate, and TicketDetail.
import client from './client';

export async function fetchTickets(params, signal) {
  const { data } = await client.get('/tickets', { params, signal });
  return { tickets: data.data.tickets, meta: data.meta };
}

export async function fetchTicket(id) {
  const { data } = await client.get(`/tickets/${id}`);
  return data.data.ticket;
}

export async function createTicket(payload) {
  const { data } = await client.post('/tickets', payload);
  return data.data.ticket;
}

export async function editTicket(id, payload) {
  const { data } = await client.patch(`/tickets/${id}`, payload);
  return data.data.ticket;
}

export async function assignTicket(id, assigneeId) {
  const { data } = await client.post(`/tickets/${id}/assign`, { assigneeId });
  return data.data.ticket;
}

export async function transitionTicketStatus(id, payload) {
  const { data } = await client.post(`/tickets/${id}/status`, payload);
  return data.data.ticket;
}

export async function deleteTicket(id) {
  await client.delete(`/tickets/${id}`);
}

export async function fetchComments(ticketId) {
  const { data } = await client.get(`/tickets/${ticketId}/comments`);
  return data.data.comments;
}

export async function addComment(ticketId, payload) {
  const { data } = await client.post(`/tickets/${ticketId}/comments`, payload);
  return data.data.comment;
}

export async function deleteComment(commentId) {
  await client.delete(`/comments/${commentId}`);
}

export async function fetchActivity(ticketId) {
  const { data } = await client.get(`/tickets/${ticketId}/activity`);
  return data.data.activity;
}
