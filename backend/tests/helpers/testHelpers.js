// Shared test helpers for creating users, categories, and logging in during integration tests.
// Imported by backend/tests/integration/*.test.js.
const request = require('supertest');
const bcrypt = require('bcryptjs');
const app = require('../../src/app');
const User = require('../../src/models/User');
const Category = require('../../src/models/Category');
const { ROLES } = require('../../src/utils/constants');

async function createUser({
  name = 'Test User',
  email = 'test@example.com',
  password = 'Password123!',
  role = ROLES.REQUESTER,
  isActive = true
} = {}) {
  const passwordHash = await bcrypt.hash(password, 4);
  return User.create({ name, email, passwordHash, role, isActive });
}

const { signToken } = require('../../src/utils/token');

async function loginAs(email) {
  const user = await User.findOne({ email: email.toLowerCase() });
  return signToken(user._id);
}

async function createCategory(name = 'Network', isActive = true) {
  return Category.create({ name, description: `${name} issues`, isActive });
}

module.exports = { createUser, loginAs, createCategory };
