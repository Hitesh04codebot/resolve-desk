// Idempotent seed script creating the initial admin (from env), sample agents, requesters, categories, and tickets.
// Run via: npm run seed
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const env = require('../config/env');
const { connectDatabase } = require('../config/db');
const User = require('../models/User');
const Category = require('../models/Category');
const Counter = require('../models/Counter');
const Ticket = require('../models/Ticket');
const ActivityLog = require('../models/ActivityLog');
const { calculateDueAt } = require('../config/sla');
const { ROLES, PRIORITIES, TICKET_STATUSES, ACTIVITY_ACTIONS } = require('../utils/constants');

async function upsertUser({ name, email, password, role }) {
  const existing = await User.findOne({ email });
  if (existing) return existing;
  const passwordHash = await bcrypt.hash(password, env.bcryptRounds);
  return User.create({ name, email, passwordHash, role, isActive: true });
}

async function seed() {
  const adminEmail = process.env.SEED_ADMIN_EMAIL;
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  if (!adminEmail || !adminPassword) {
    console.error('SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD must be set');
    process.exit(1);
  }

  await connectDatabase(env.mongodbUri);

  const admin = await upsertUser({
    name: 'Admin Lead',
    email: adminEmail.toLowerCase(),
    password: adminPassword,
    role: ROLES.ADMIN
  });

  const agent1 = await upsertUser({
    name: 'Ravi Sharma',
    email: 'ravi@resolvedesk.local',
    password: 'Password123!',
    role: ROLES.AGENT
  });

  const agent2 = await upsertUser({
    name: 'Meera Nair',
    email: 'meera@resolvedesk.local',
    password: 'Password123!',
    role: ROLES.AGENT
  });

  const req1 = await upsertUser({
    name: 'Ananya Rao',
    email: 'ananya@resolvedesk.local',
    password: 'Password123!',
    role: ROLES.REQUESTER
  });

  const req2 = await upsertUser({
    name: 'Kabir Patel',
    email: 'kabir@resolvedesk.local',
    password: 'Password123!',
    role: ROLES.REQUESTER
  });

  const req3 = await upsertUser({
    name: 'Sara Khan',
    email: 'sara@resolvedesk.local',
    password: 'Password123!',
    role: ROLES.REQUESTER
  });

  const categoryDefs = [
    { name: 'Network', description: 'VPN, Wi-Fi and connectivity problems' },
    { name: 'Hardware', description: 'Laptops, monitors, peripherals' },
    { name: 'Software', description: 'OS, office tools, licenses' },
    { name: 'Access', description: 'Accounts, SSO, permissions' },
    { name: 'Facilities', description: 'Meeting rooms, badges, HVAC' }
  ];

  const categories = [];
  for (const def of categoryDefs) {
    let cat = await Category.findOne({ name: def.name }).collation({ locale: 'en', strength: 2 });
    if (!cat) cat = await Category.create(def);
    categories.push(cat);
  }

  const existingTickets = await Ticket.countDocuments();
  if (existingTickets === 0) {
    const now = new Date();
    const sampleSpecs = [
      { title: 'VPN fails with error 809', cat: 0, prio: PRIORITIES.HIGH, status: TICKET_STATUSES.IN_PROGRESS, req: req1, ass: agent1 },
      { title: 'Laptop battery drains in 30 minutes', cat: 1, prio: PRIORITIES.MEDIUM, status: TICKET_STATUSES.OPEN, req: req2, ass: null },
      { title: 'Need Figma editor license', cat: 2, prio: PRIORITIES.LOW, status: TICKET_STATUSES.OPEN, req: req3, ass: null },
      { title: 'Cannot access staging AWS console', cat: 3, prio: PRIORITIES.URGENT, status: TICKET_STATUSES.OPEN, req: req1, ass: null },
      { title: 'Projector flickering in Room 4B', cat: 4, prio: PRIORITIES.MEDIUM, status: TICKET_STATUSES.ON_HOLD, req: req2, ass: agent2 },
      { title: 'Wi-Fi drops on 3rd floor', cat: 0, prio: PRIORITIES.HIGH, status: TICKET_STATUSES.RESOLVED, req: req3, ass: agent1 },
      { title: 'Requesting external monitor', cat: 1, prio: PRIORITIES.LOW, status: TICKET_STATUSES.CLOSED, req: req1, ass: agent2 },
      { title: 'Outlook calendar sync stuck', cat: 2, prio: PRIORITIES.MEDIUM, status: TICKET_STATUSES.IN_PROGRESS, req: req2, ass: agent1 },
      { title: 'New hire GitHub org invite', cat: 3, prio: PRIORITIES.HIGH, status: TICKET_STATUSES.RESOLVED, req: req3, ass: agent2 },
      { title: 'AC too cold in Bay 2', cat: 4, prio: PRIORITIES.LOW, status: TICKET_STATUSES.OPEN, req: req1, ass: null },
      { title: 'DNS resolution slow on office LAN', cat: 0, prio: PRIORITIES.URGENT, status: TICKET_STATUSES.IN_PROGRESS, req: req2, ass: agent1 },
      { title: 'USB-C dock not charging', cat: 1, prio: PRIORITIES.HIGH, status: TICKET_STATUSES.OPEN, req: req3, ass: null },
      { title: 'Docker Desktop license renewal', cat: 2, prio: PRIORITIES.MEDIUM, status: TICKET_STATUSES.CLOSED, req: req1, ass: agent1 },
      { title: 'Reset 2FA for Okta account', cat: 3, prio: PRIORITIES.URGENT, status: TICKET_STATUSES.OPEN, req: req2, ass: null },
      { title: 'Replace broken chair armrest', cat: 4, prio: PRIORITIES.LOW, status: TICKET_STATUSES.OPEN, req: req3, ass: null }
    ];

    for (let i = 0; i < sampleSpecs.length; i += 1) {
      const spec = sampleSpecs[i];
      const ticketNumber = i + 1;
      const resolvedAt =
        spec.status === TICKET_STATUSES.RESOLVED || spec.status === TICKET_STATUSES.CLOSED
          ? now
          : null;
      const closedAt = spec.status === TICKET_STATUSES.CLOSED ? now : null;

      const ticket = await Ticket.create({
        ticketNumber,
        title: spec.title,
        description: `Sample description for ${spec.title}. Please investigate and update.`,
        category: categories[spec.cat]._id,
        priority: spec.prio,
        status: spec.status,
        requester: spec.req._id,
        assignee: spec.ass ? spec.ass._id : null,
        dueAt: calculateDueAt(spec.prio, now),
        resolvedAt,
        closedAt
      });

      await ActivityLog.create({
        ticket: ticket._id,
        actor: spec.req._id,
        action: ACTIVITY_ACTIONS.CREATED
      });
    }

    await Counter.findOneAndUpdate(
      { _id: 'ticket' },
      { $set: { seq: sampleSpecs.length } },
      { upsert: true }
    );
  }

  console.log(`Seed complete (admin: ${admin.email})`);
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
