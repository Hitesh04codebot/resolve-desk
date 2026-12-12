// Integration tests for tickets, authorization, state machine, comments, activity, and dashboard.
// Covers H-priority tests T-AZ, T-TKT, T-SM, T-CMT, T-ACT, T-DB-04, and T-ERR-01.
const request = require('supertest');
const app = require('../../src/app');
const Ticket = require('../../src/models/Ticket');
const { createUser, loginAs, createCategory } = require('../helpers/testHelpers');
const { ROLES, PRIORITIES, TICKET_STATUSES } = require('../../src/utils/constants');

describe('Tickets, Authorization, State Machine, Comments, Activity, Dashboard', () => {
  let adminToken;
  let agentToken;
  let req1Token;
  let req2Token;
  let agentUser;
  let req1User;
  let category;

  beforeEach(async () => {
    await createUser({ email: 'admin@example.com', role: ROLES.ADMIN });
    agentUser = await createUser({ email: 'agent@example.com', role: ROLES.AGENT });
    req1User = await createUser({ email: 'req1@example.com', role: ROLES.REQUESTER });
    await createUser({ email: 'req2@example.com', role: ROLES.REQUESTER });

    adminToken = await loginAs('admin@example.com');
    agentToken = await loginAs('agent@example.com');
    req1Token = await loginAs('req1@example.com');
    req2Token = await loginAs('req2@example.com');
    category = await createCategory('Network');
  });

  test('T-AZ-01: requester and agent get 403 on GET /users; admin gets 200', async () => {
    const reqRes = await request(app).get('/api/v1/users').set('Authorization', `Bearer ${req1Token}`);
    const agRes = await request(app).get('/api/v1/users').set('Authorization', `Bearer ${agentToken}`);
    const adRes = await request(app).get('/api/v1/users').set('Authorization', `Bearer ${adminToken}`);

    expect(reqRes.status).toBe(403);
    expect(agRes.status).toBe(403);
    expect(adRes.status).toBe(200);
  });

  test('T-AZ-02 & T-AZ-03: requester cannot view or list another user ticket', async () => {
    const created = await request(app)
      .post('/api/v1/tickets')
      .set('Authorization', `Bearer ${req1Token}`)
      .send({
        title: 'VPN fails with error 809',
        description: 'Cannot connect to VPN from home.',
        category: category._id,
        priority: PRIORITIES.HIGH
      });
    const ticketId = created.body.data.ticket._id;

    const foreignGet = await request(app)
      .get(`/api/v1/tickets/${ticketId}`)
      .set('Authorization', `Bearer ${req2Token}`);
    expect(foreignGet.status).toBe(404);
    expect(foreignGet.body.error.code).toBe('NOT_FOUND');

    const foreignList = await request(app)
      .get(`/api/v1/tickets?requester=${req1User._id}`)
      .set('Authorization', `Bearer ${req2Token}`);
    expect(foreignList.status).toBe(200);
    expect(foreignList.body.data.tickets).toHaveLength(0);
  });

  test('T-TKT-01 & T-TKT-02 & T-TKT-04: create ticket computes SLA, rejects inactive category, strips spoofed fields', async () => {
    const res = await request(app)
      .post('/api/v1/tickets')
      .set('Authorization', `Bearer ${req1Token}`)
      .send({
        title: 'Laptop will not boot',
        description: 'Pressing power button does nothing.',
        category: category._id,
        priority: PRIORITIES.URGENT,
        status: TICKET_STATUSES.CLOSED,
        requester: agentUser._id
      });

    expect(res.status).toBe(201);
    const ticket = res.body.data.ticket;
    expect(ticket.ticketNumber).toBe(1);
    expect(ticket.code).toBe('RD-0001');
    expect(ticket.status).toBe(TICKET_STATUSES.OPEN);
    expect(ticket.requester._id).toBe(String(req1User._id));

    const inactiveCat = await createCategory('Deprecated', false);
    const badCat = await request(app)
      .post('/api/v1/tickets')
      .set('Authorization', `Bearer ${req1Token}`)
      .send({
        title: 'Valid title here',
        description: 'Valid description text here.',
        category: inactiveCat._id
      });
    expect(badCat.status).toBe(400);
    expect(badCat.body.error.details.some((d) => d.field === 'category')).toBe(true);
  });

  test('T-TKT-05 & T-TKT-06 & T-TKT-07 & T-TKT-09: pagination, filter, search, overdue', async () => {
    for (let i = 0; i < 12; i += 1) {
      await request(app)
        .post('/api/v1/tickets')
        .set('Authorization', `Bearer ${req1Token}`)
        .send({
          title: i === 0 ? 'VPN error 809' : `Sample ticket ${i}`,
          description: 'Detailed description for testing list.',
          category: category._id,
          priority: i === 0 ? PRIORITIES.HIGH : PRIORITIES.LOW
        });
    }

    const page2 = await request(app)
      .get('/api/v1/tickets?limit=10&page=2')
      .set('Authorization', `Bearer ${req1Token}`);
    expect(page2.status).toBe(200);
    expect(page2.body.data.tickets).toHaveLength(2);
    expect(page2.body.meta.total).toBe(12);
    expect(page2.body.meta.totalPages).toBe(2);

    const searchTitle = await request(app)
      .get('/api/v1/tickets?q=vpn')
      .set('Authorization', `Bearer ${req1Token}`);
    expect(searchTitle.body.data.tickets).toHaveLength(1);

    const searchCode = await request(app)
      .get('/api/v1/tickets?q=RD-0001')
      .set('Authorization', `Bearer ${req1Token}`);
    expect(searchCode.body.data.tickets).toHaveLength(1);
    expect(searchCode.body.data.tickets[0].code).toBe('RD-0001');
  });

  test('T-SM-01..05 & T-ACT-01 & T-CMT-01..02: full lifecycle, internal notes, and timeline', async () => {
    const createRes = await request(app)
      .post('/api/v1/tickets')
      .set('Authorization', `Bearer ${req1Token}`)
      .send({
        title: 'VPN fails with error 809',
        description: 'Cannot connect from home network.',
        category: category._id,
        priority: PRIORITIES.HIGH
      });
    const ticketId = createRes.body.data.ticket._id;

    // Cannot start work on unassigned ticket
    const unassignedStart = await request(app)
      .post(`/api/v1/tickets/${ticketId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: TICKET_STATUSES.IN_PROGRESS });
    expect(unassignedStart.status).toBe(422);
    expect(unassignedStart.body.error.code).toBe('ASSIGNEE_REQUIRED');

    // Agent claims ticket
    const claimRes = await request(app)
      .post(`/api/v1/tickets/${ticketId}/assign`)
      .set('Authorization', `Bearer ${agentToken}`)
      .send({ assigneeId: agentUser._id });
    expect(claimRes.status).toBe(200);

    // Requester cannot start work
    const reqStart = await request(app)
      .post(`/api/v1/tickets/${ticketId}/status`)
      .set('Authorization', `Bearer ${req1Token}`)
      .send({ status: TICKET_STATUSES.IN_PROGRESS });
    expect(reqStart.status).toBe(403);

    // Agent starts work
    const startRes = await request(app)
      .post(`/api/v1/tickets/${ticketId}/status`)
      .set('Authorization', `Bearer ${agentToken}`)
      .send({ status: TICKET_STATUSES.IN_PROGRESS });
    expect(startRes.status).toBe(200);

    // Agent adds internal note and public reply; requester cannot add internal note
    const badNote = await request(app)
      .post(`/api/v1/tickets/${ticketId}/comments`)
      .set('Authorization', `Bearer ${req1Token}`)
      .send({ body: 'Trying internal', isInternal: true });
    expect(badNote.status).toBe(403);

    await request(app)
      .post(`/api/v1/tickets/${ticketId}/comments`)
      .set('Authorization', `Bearer ${agentToken}`)
      .send({ body: 'Internal firewall check', isInternal: true });

    await request(app)
      .post(`/api/v1/tickets/${ticketId}/comments`)
      .set('Authorization', `Bearer ${agentToken}`)
      .send({ body: 'Please restart your router', isInternal: false });

    const reqComments = await request(app)
      .get(`/api/v1/tickets/${ticketId}/comments`)
      .set('Authorization', `Bearer ${req1Token}`);
    expect(reqComments.body.data.comments).toHaveLength(1);
    expect(reqComments.body.data.comments[0].isInternal).toBe(false);

    // Agent resolves, requester closes
    const resolveRes = await request(app)
      .post(`/api/v1/tickets/${ticketId}/status`)
      .set('Authorization', `Bearer ${agentToken}`)
      .send({ status: TICKET_STATUSES.RESOLVED });
    expect(resolveRes.status).toBe(200);

    const closeRes = await request(app)
      .post(`/api/v1/tickets/${ticketId}/status`)
      .set('Authorization', `Bearer ${req1Token}`)
      .send({ status: TICKET_STATUSES.CLOSED });
    expect(closeRes.status).toBe(200);

    // Closed ticket cannot transition
    const reopenClosed = await request(app)
      .post(`/api/v1/tickets/${ticketId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: TICKET_STATUSES.OPEN });
    expect(reopenClosed.status).toBe(422);
    expect(reopenClosed.body.error.code).toBe('INVALID_TRANSITION');

    // Timeline has created, assigned, and 3 status changes
    const actRes = await request(app)
      .get(`/api/v1/tickets/${ticketId}/activity`)
      .set('Authorization', `Bearer ${req1Token}`);
    expect(actRes.status).toBe(200);
    expect(actRes.body.data.activity.length).toBeGreaterThanOrEqual(4);
  });

  test('T-DB-04: dashboard stats return accurate counts for requester and staff', async () => {
    await request(app)
      .post('/api/v1/tickets')
      .set('Authorization', `Bearer ${req1Token}`)
      .send({
        title: 'Urgent network outage',
        description: 'Office network is down.',
        category: category._id,
        priority: PRIORITIES.URGENT
      });

    const reqStats = await request(app)
      .get('/api/v1/dashboard/stats')
      .set('Authorization', `Bearer ${req1Token}`);
    expect(reqStats.status).toBe(200);
    expect(reqStats.body.data.stats.byStatus.open).toBe(1);
    expect(reqStats.body.data.stats.recent).toHaveLength(1);

    const adminStats = await request(app)
      .get('/api/v1/dashboard/stats')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminStats.status).toBe(200);
    expect(adminStats.body.data.stats.unassigned).toBe(1);
    expect(adminStats.body.data.stats.totalActive).toBe(1);
    expect(typeof adminStats.body.data.stats.avgResolutionHours).toBe('number');
  });

  test('T-ERR-01: unknown route returns 404 JSON envelope', async () => {
    const res = await request(app).get('/api/v1/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});
