const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { createApp } = require('../src/app');
const { seedIfEmpty } = require('../src/seed/seedData');
const { createDemoApp } = require('../src/seed/demoCatalog');
const User = require('../src/models/User');

let mongod;
let app;
let studentToken;
let adminToken;
let mayaToken;

describe('Campus Gadget Hub API Integration Tests', () => {
  before(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    await seedIfEmpty();
    app = createApp();
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongod) await mongod.stop();
  });

  it('GET /api/health returns ok', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
  });

  it('Logs in seeded student and admin accounts', async () => {
    const studentRes = await request(app).post('/api/auth/login').send({
      email: 'alex.rivera@stanford.edu',
      password: 'Student123!'
    });
    assert.equal(studentRes.status, 200);
    assert.ok(studentRes.body.token);
    studentToken = studentRes.body.token;

    const mayaRes = await request(app).post('/api/auth/login').send({
      email: 'maya.lin@mit.edu',
      password: 'Student123!'
    });
    assert.equal(mayaRes.status, 200);
    mayaToken = mayaRes.body.token;

    const adminRes = await request(app).post('/api/auth/login').send({
      email: 'admin@campusgadgethub.edu',
      password: 'Admin123!'
    });
    assert.equal(adminRes.status, 200);
    assert.equal(adminRes.body.user.role, 'admin');
    adminToken = adminRes.body.token;
  });

  it('Registers a new student and verifies email', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      fullName: 'Jordan Kim',
      studentId: 'UCLA-2026-9001',
      email: 'jordan.kim@ucla.edu',
      university: 'UCLA',
      department: 'Mechanical Engineering',
      phone: '310-555-0199',
      password: 'Password123!'
    });
    assert.equal(reg.status, 201);
    assert.ok(reg.body.devVerificationCode);

    const verify = await request(app).post('/api/auth/verify-email').send({
      email: 'jordan.kim@ucla.edu',
      code: reg.body.devVerificationCode
    });
    assert.equal(verify.status, 200);
    assert.equal(verify.body.user.isEmailVerified, true);
  });

  it('Filters marketplace gadgets by search and category', async () => {
    const res = await request(app).get('/api/gadgets?search=MacBook');
    assert.equal(res.status, 200);
    assert.ok(res.body.gadgets.length >= 1);
    assert.ok(res.body.gadgets[0].title.includes('MacBook'));
    assert.equal(res.body.gadgets[0].images[0], '/assets/gadgets/macbook-1.jpg');

    const imgRes = await request(app).get('/assets/gadgets/macbook-1.jpg');
    assert.equal(imgRes.status, 200);
  });

  it('Creates, updates, wishlists, and exchanges a gadget', async () => {
    const createRes = await request(app)
      .post('/api/gadgets')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        title: 'Logitech MX Master 3S Mouse',
        category: 'Computer Accessories',
        brand: 'Logitech',
        model: 'MX Master 3S',
        price: 70,
        condition: 'Like New',
        listingType: 'sell',
        description: 'Quiet clicks ergonomic wireless mouse for coding and design.',
        university: 'Stanford University',
        exchangeAvailable: true,
        exchangePreference: 'USB-C hub or webcam',
        contactInfo: 'Stanford Main Quad'
      });
    assert.equal(createRes.status, 201);
    const createdId = createRes.body.gadget._id;

    // Wishlist toggle by Maya
    const wishRes = await request(app)
      .post(`/api/wishlist/${createdId}`)
      .set('Authorization', `Bearer ${mayaToken}`);
    assert.equal(wishRes.status, 200);
    assert.equal(wishRes.body.wishlisted, true);

    // Maya sends message to Alex about created gadget
    const convRes = await request(app)
      .post('/api/messages/conversations')
      .set('Authorization', `Bearer ${mayaToken}`)
      .send({
        recipientId: createRes.body.gadget.seller._id,
        gadgetId: createdId,
        initialMessage: 'Hi, is the MX Master 3S still available?'
      });
    assert.equal(convRes.status, 201);

    // Maya buys it
    const buyRes = await request(app)
      .post(`/api/transactions/buy/${createdId}`)
      .set('Authorization', `Bearer ${mayaToken}`)
      .send({ meetingLocation: 'Campus Cafe' });
    assert.equal(buyRes.status, 201);
    assert.equal(buyRes.body.gadget.status, 'sold');
  });

  it('Restricts admin routes to admin role and serves admin overview', async () => {
    const forbidden = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(forbidden.status, 403);

    const allowed = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(allowed.status, 200);
    assert.ok(allowed.body.stats.totalStudents >= 3);
  });

  it('Allows Vercel deployment origin with X-Forwarded-For proxy headers', async () => {
    const vercelOrigin = 'https://student-gadgets-exchange.vercel.app';
    const loginRes = await request(app)
      .post('/api/auth/login')
      .set('Origin', vercelOrigin)
      .set('X-Forwarded-For', '203.0.113.42')
      .send({
        email: 'admin@campusgadgethub.edu',
        password: 'Admin123!'
      });
    assert.equal(loginRes.status, 200);
    assert.equal(loginRes.headers['access-control-allow-origin'], vercelOrigin);
    assert.equal(loginRes.body.user.role, 'admin');

    const overviewRes = await request(app)
      .get('/api/admin/overview')
      .set('Origin', vercelOrigin)
      .set('X-Forwarded-For', '203.0.113.42')
      .set('Authorization', `Bearer ${loginRes.body.token}`);
    assert.equal(overviewRes.status, 200);
  });

  it('Restores missing admin account when categories exist and handles concurrent seeding', async () => {
    await User.deleteOne({ email: 'admin@campusgadgethub.edu' });

    await Promise.all([seedIfEmpty(), seedIfEmpty(), seedIfEmpty()]);

    const restoredAdmin = await User.findOne({ email: 'admin@campusgadgethub.edu' });
    assert.ok(restoredAdmin);
    assert.equal(restoredAdmin.role, 'admin');
    assert.equal(restoredAdmin.status, 'active');

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'admin@campusgadgethub.edu',
      password: 'Admin123!'
    });
    assert.equal(loginRes.status, 200);
    assert.equal(loginRes.body.user.role, 'admin');
  });

  it('Serves Preview Demo Mode catalog, sign-in, and dashboards when MONGO_URI is unset', async () => {
    const demoApp = createDemoApp();

    const catRes = await request(demoApp).get('/api/categories').expect(200);
    assert.equal(catRes.body.demoMode, true);
    assert.equal(catRes.body.categories.length, 9);

    const listRes = await request(demoApp).get('/api/gadgets?featured=true&limit=4').expect(200);
    assert.equal(listRes.body.gadgets.length, 4);
    assert.equal(listRes.body.gadgets[0].images[0], '/assets/gadgets/macbook-1.jpg');

    const detailRes = await request(demoApp).get('/api/gadgets/demo-gadget-macbook').expect(200);
    assert.equal(detailRes.body.gadget.title.includes('MacBook'), true);

    await request(demoApp)
      .post('/api/auth/login')
      .send({ email: 'alex.rivera@stanford.edu', password: 'WrongPassword!' })
      .expect(401);

    const studentLogin = await request(demoApp)
      .post('/api/auth/login')
      .send({ email: 'alex.rivera@stanford.edu', password: 'Student123!' })
      .expect(200);
    assert.ok(studentLogin.body.token);
    assert.equal(studentLogin.body.demoMode, true);

    const studentDash = await request(demoApp)
      .get('/api/dashboard/student')
      .set('Authorization', `Bearer ${studentLogin.body.token}`)
      .expect(200);
    assert.equal(studentDash.body.demoMode, true);
    assert.ok(studentDash.body.stats);

    await request(demoApp)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${studentLogin.body.token}`)
      .expect(403);

    const adminLogin = await request(demoApp)
      .post('/api/auth/login')
      .send({ email: 'admin@campusgadgethub.edu', password: 'Admin123!' })
      .expect(200);
    assert.equal(adminLogin.body.user.role, 'admin');

    const meRes = await request(demoApp)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${adminLogin.body.token}`)
      .expect(200);
    assert.equal(meRes.body.user.email, 'admin@campusgadgethub.edu');

    const adminOverview = await request(demoApp)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${adminLogin.body.token}`)
      .expect(200);
    assert.equal(adminOverview.body.demoMode, true);
    assert.ok(adminOverview.body.stats);

    await request(demoApp)
      .post('/api/gadgets')
      .set('Authorization', `Bearer ${studentLogin.body.token}`)
      .send({ title: 'Test' })
      .expect(503);
  });

  it('Registers and verifies a new student in Preview Demo Mode across stateless instances', async () => {
    const demoApp1 = createDemoApp();
    const demoApp2 = createDemoApp();

    // Missing required fields -> 400
    await request(demoApp1)
      .post('/api/auth/register')
      .send({ fullName: 'Incomplete Student', email: 'inc@stanford.edu' })
      .expect(400);

    // Duplicate built-in email -> 409
    await request(demoApp1)
      .post('/api/auth/register')
      .send({
        fullName: 'Duplicate User',
        studentId: 'NEW-9999',
        email: 'alex.rivera@stanford.edu',
        university: 'Stanford University',
        department: 'CS',
        phone: '555-0199',
        password: 'Password123!'
      })
      .expect(409);

    // Register via multipart/form-data just like RegisterPage.jsx
    const regRes = await request(demoApp1)
      .post('/api/auth/register')
      .field('fullName', 'Nadia Rahman')
      .field('studentId', 'STU-2026-9901')
      .field('email', 'nadia.rahman@cornell.edu')
      .field('university', 'Cornell University')
      .field('department', 'Electrical Engineering')
      .field('phone', '+1 555 889 1122')
      .field('password', 'CampusPass123!')
      .expect(201);

    assert.ok(regRes.body.token);
    assert.ok(regRes.body.devVerificationCode);
    assert.equal(regRes.body.user.email, 'nadia.rahman@cornell.edu');
    assert.equal(regRes.body.user.isEmailVerified, false);
    assert.equal(regRes.body.demoMode, true);

    // Warm login works with newly registered password
    const newLogin = await request(demoApp1)
      .post('/api/auth/login')
      .send({ email: 'nadia.rahman@cornell.edu', password: 'CampusPass123!' })
      .expect(200);
    assert.ok(newLogin.body.token);

    // Cold/separate serverless instance recognizes JWT user + verifies email code
    const meCold = await request(demoApp2)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${regRes.body.token}`)
      .expect(200);
    assert.equal(meCold.body.user.email, 'nadia.rahman@cornell.edu');

    const verifyCold = await request(demoApp2)
      .post('/api/auth/verify-email')
      .set('Authorization', `Bearer ${regRes.body.token}`)
      .send({
        email: 'nadia.rahman@cornell.edu',
        code: regRes.body.devVerificationCode
      })
      .expect(200);
    assert.equal(verifyCold.body.user.isEmailVerified, true);
    assert.ok(verifyCold.body.token);

    const meVerified = await request(demoApp2)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${verifyCold.body.token}`)
      .expect(200);
    assert.equal(meVerified.body.user.isEmailVerified, true);
  });
});
