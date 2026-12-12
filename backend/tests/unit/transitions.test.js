// Unit tests for the ticket status transition table and role/ownership checks.
// Verifies valid pairs, invalid pairs, and actor permissions.
const { findTransition, canActorPerformTransition } = require('../../src/config/transitions');
const { ROLES, TICKET_STATUSES } = require('../../src/utils/constants');

describe('Transition table', () => {
  test('finds valid transitions and rejects invalid ones', () => {
    expect(findTransition(TICKET_STATUSES.OPEN, TICKET_STATUSES.IN_PROGRESS)).not.toBeNull();
    expect(findTransition(TICKET_STATUSES.OPEN, TICKET_STATUSES.RESOLVED)).toBeNull();
    expect(findTransition(TICKET_STATUSES.CLOSED, TICKET_STATUSES.OPEN)).toBeNull();
  });

  test('enforces role and ownership on transitions', () => {
    const startRule = findTransition(TICKET_STATUSES.OPEN, TICKET_STATUSES.IN_PROGRESS);
    const ticket = { requester: 'req1', assignee: 'agent1' };

    expect(canActorPerformTransition(startRule, ticket, { _id: 'agent1', role: ROLES.AGENT })).toBe(true);
    expect(canActorPerformTransition(startRule, ticket, { _id: 'agent2', role: ROLES.AGENT })).toBe(false);
    expect(canActorPerformTransition(startRule, ticket, { _id: 'req1', role: ROLES.REQUESTER })).toBe(false);
    expect(canActorPerformTransition(startRule, ticket, { _id: 'admin1', role: ROLES.ADMIN })).toBe(true);
  });
});
