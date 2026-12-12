// Unit tests for SLA due date calculation and overdue detection.
// Covers T-SLA-01 and T-SLA-02.
const { calculateDueAt, isOverdue } = require('../../src/config/sla');
const { PRIORITIES, TICKET_STATUSES } = require('../../src/utils/constants');

describe('SLA helpers', () => {
  const baseTime = new Date('2026-12-12T00:00:00.000Z');

  test('T-SLA-01: calculateDueAt adds 8, 24, 48, 72 hours for urgent, high, medium, low', () => {
    expect(calculateDueAt(PRIORITIES.URGENT, baseTime)).toEqual(new Date('2026-12-12T08:00:00.000Z'));
    expect(calculateDueAt(PRIORITIES.HIGH, baseTime)).toEqual(new Date('2026-12-13T00:00:00.000Z'));
    expect(calculateDueAt(PRIORITIES.MEDIUM, baseTime)).toEqual(new Date('2026-12-14T00:00:00.000Z'));
    expect(calculateDueAt(PRIORITIES.LOW, baseTime)).toEqual(new Date('2026-12-15T00:00:00.000Z'));
  });

  test('T-SLA-02: isOverdue returns true for open past due, false for resolved past due, false for open future', () => {
    const now = new Date('2026-12-12T12:00:00.000Z');
    const pastDue = new Date('2026-12-12T10:00:00.000Z');
    const futureDue = new Date('2026-12-12T18:00:00.000Z');

    expect(isOverdue({ status: TICKET_STATUSES.OPEN, dueAt: pastDue }, now)).toBe(true);
    expect(isOverdue({ status: TICKET_STATUSES.RESOLVED, dueAt: pastDue }, now)).toBe(false);
    expect(isOverdue({ status: TICKET_STATUSES.CLOSED, dueAt: pastDue }, now)).toBe(false);
    expect(isOverdue({ status: TICKET_STATUSES.OPEN, dueAt: futureDue }, now)).toBe(false);
  });
});
