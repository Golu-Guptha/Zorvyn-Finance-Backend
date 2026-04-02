/**
 * Full System Verification — All Phases 1-6
 * Runs a complete end-to-end check of every module
 */

const BASE = 'http://localhost:3000/api';
let passCount = 0;
let failCount = 0;
const failures = [];

async function request(method, url, body = null, token = null) {
  const opts = { method, headers: { 'Content-Type': 'application/json' } };
  if (body) opts.body = JSON.stringify(body);
  if (token) opts.headers['Authorization'] = `Bearer ${token}`;
  try {
    const res = await fetch(url, opts);
    const data = await res.json();
    return { status: res.status, data };
  } catch (e) {
    return { status: 0, data: {}, error: e.message };
  }
}

function check(name, condition) {
  if (condition) { console.log(`  ✓ ${name}`); passCount++; }
  else { console.log(`  ✗ ${name}`); failCount++; failures.push(name); }
}

async function run() {
  console.log('╔══════════════════════════════════════╗');
  console.log('║   ZORVYN FULL SYSTEM VERIFICATION    ║');
  console.log('╚══════════════════════════════════════╝\n');

  // ─── PHASE 1: Server & DB Health ─────────────────────────
  console.log('── Phase 1: Server & Database Health ──');
  let r = await request('GET', 'http://localhost:3000/health');
  check('Health endpoint returns 200', r.status === 200);
  check('Health response has success:true', r.data.success === true);

  // ─── PHASE 2: Authentication ──────────────────────────────
  console.log('\n── Phase 2: Authentication ──');

  // Register
  const uniqueEmail = `verify_${Date.now()}@test.com`;
  r = await request('POST', `${BASE}/auth/register`, { name: 'Test', email: uniqueEmail, password: 'secure123' });
  check('Register: returns 201', r.status === 201);
  check('Register: has token', typeof r.data.data?.token === 'string');
  check('Register: role defaults to VIEWER', r.data.data?.user?.role === 'VIEWER');

  // Duplicate registration
  r = await request('POST', `${BASE}/auth/register`, { name: 'Test', email: uniqueEmail, password: 'secure123' });
  check('Register: duplicate returns 409', r.status === 409);

  // Validation
  r = await request('POST', `${BASE}/auth/register`, {});
  check('Register: empty body returns 400', r.status === 400);

  // Login
  r = await request('POST', `${BASE}/auth/login`, { email: 'admin@zorvyn.com', password: 'password123' });
  check('Login: admin login returns 200', r.status === 200);
  check('Login: has token', typeof r.data.data?.token === 'string');
  const adminToken = r.data.data?.token;
  const adminId = r.data.data?.user?.id;

  r = await request('POST', `${BASE}/auth/login`, { email: 'analyst@zorvyn.com', password: 'password123' });
  const analystToken = r.data.data?.token;

  r = await request('POST', `${BASE}/auth/login`, { email: 'viewer@zorvyn.com', password: 'password123' });
  const viewerToken = r.data.data?.token;
  const viewerId = r.data.data?.user?.id;

  r = await request('POST', `${BASE}/auth/login`, { email: 'nobody@x.com', password: 'wrong' });
  check('Login: wrong credentials returns 401', r.status === 401);

  // /me
  r = await request('GET', `${BASE}/auth/me`, null, adminToken);
  check('/me: returns admin profile', r.status === 200 && r.data.data?.role === 'ADMIN');
  r = await request('GET', `${BASE}/auth/me`);
  check('/me: no token returns 401', r.status === 401);

  // ─── PHASE 3: User Management ─────────────────────────────
  console.log('\n── Phase 3: User Management ──');

  r = await request('GET', `${BASE}/users`, null, adminToken);
  check('Users: admin lists users (200)', r.status === 200);
  check('Users: has pagination', r.data.data?.pagination !== undefined);

  r = await request('GET', `${BASE}/users`, null, viewerToken);
  check('Users: viewer blocked (403)', r.status === 403);

  r = await request('GET', `${BASE}/users?page=1&limit=2`, null, adminToken);
  check('Users: pagination works', r.data.data?.users?.length <= 2);

  r = await request('GET', `${BASE}/users?role=ADMIN`, null, adminToken);
  check('Users: role filter works', r.data.data?.users?.every(u => u.role === 'ADMIN'));

  r = await request('GET', `${BASE}/users/${viewerId}`, null, adminToken);
  check('Users: get single user (200)', r.status === 200);
  check('Users: has totalRecords field', r.data.data?.totalRecords !== undefined);

  r = await request('PATCH', `${BASE}/users/${viewerId}`, { role: 'ANALYST' }, adminToken);
  check('Users: role update works', r.status === 200 && r.data.data?.role === 'ANALYST');
  await request('PATCH', `${BASE}/users/${viewerId}`, { role: 'VIEWER' }, adminToken); // revert

  r = await request('PATCH', `${BASE}/users/${adminId}`, { role: 'VIEWER' }, adminToken);
  check('Users: cannot change own role (400)', r.status === 400);

  r = await request('DELETE', `${BASE}/users/${adminId}`, null, adminToken);
  check('Users: cannot delete self (400)', r.status === 400);

  r = await request('GET', `${BASE}/users/not-a-uuid`, null, adminToken);
  check('Users: bad UUID returns 400', r.status === 400);

  // ─── PHASE 4: Financial Records ───────────────────────────
  console.log('\n── Phase 4: Financial Records ──');

  r = await request('POST', `${BASE}/records`, { amount: 75000, type: 'INCOME', category: 'Verification', date: '2025-06-01', description: 'verify run' }, adminToken);
  check('Records: admin creates (201)', r.status === 201);
  check('Records: has createdBy', r.data.data?.createdBy !== undefined);
  const testRecordId = r.data.data?.id;

  r = await request('POST', `${BASE}/records`, { amount: 100, type: 'INCOME', category: 'X', date: '2025-01-01' }, viewerToken);
  check('Records: viewer blocked from create (403)', r.status === 403);

  r = await request('GET', `${BASE}/records`, null, viewerToken);
  check('Records: viewer can read (200)', r.status === 200);

  r = await request('GET', `${BASE}/records?type=INCOME`, null, adminToken);
  check('Records: type filter works', r.data.data?.records?.every(rec => rec.type === 'INCOME'));

  r = await request('GET', `${BASE}/records?sortBy=amount&sortOrder=asc`, null, adminToken);
  const amounts = r.data.data?.records?.map(rec => Number(rec.amount)) || [];
  check('Records: sort works', amounts.every((v, i) => i === 0 || v >= amounts[i - 1]));

  r = await request('PATCH', `${BASE}/records/${testRecordId}`, { amount: 80000 }, adminToken);
  check('Records: update works (200)', r.status === 200 && Number(r.data.data?.amount) === 80000);

  r = await request('PATCH', `${BASE}/records/${testRecordId}`, { amount: 999 }, viewerToken);
  check('Records: viewer blocked from update (403)', r.status === 403);

  r = await request('DELETE', `${BASE}/records/${testRecordId}`, null, adminToken);
  check('Records: soft delete works (200)', r.status === 200);

  r = await request('GET', `${BASE}/records/${testRecordId}`, null, adminToken);
  check('Records: deleted record returns 404', r.status === 404);

  // ─── PHASE 5: Dashboard Analytics ────────────────────────
  console.log('\n── Phase 5: Dashboard Analytics ──');

  r = await request('GET', `${BASE}/dashboard/summary`, null, adminToken);
  check('Dashboard: summary returns 200', r.status === 200);
  check('Dashboard: has totalIncome', typeof r.data.data?.totalIncome === 'number');
  check('Dashboard: net = income - expense',
    r.data.data?.netBalance === r.data.data?.totalIncome - r.data.data?.totalExpense);
  console.log(`  → Income: ${r.data.data?.totalIncome}, Expense: ${r.data.data?.totalExpense}, Net: ${r.data.data?.netBalance}`);

  r = await request('GET', `${BASE}/dashboard/summary`, null, viewerToken);
  check('Dashboard: viewer blocked (403)', r.status === 403);

  r = await request('GET', `${BASE}/dashboard/category-breakdown`, null, analystToken);
  check('Dashboard: breakdown returns 200', r.status === 200);
  check('Dashboard: breakdown is array', Array.isArray(r.data.data));

  r = await request('GET', `${BASE}/dashboard/trends`, null, analystToken);
  check('Dashboard: trends returns 200', r.status === 200);

  r = await request('GET', `${BASE}/dashboard/recent-activity?limit=5`, null, adminToken);
  check('Dashboard: recent activity (200)', r.status === 200);
  check('Dashboard: activity has createdBy', r.data.data?.[0]?.createdBy !== undefined);
  check('Dashboard: limit=5 respected', r.data.data?.length <= 5);

  // ─── PHASE 6: Rate Limiting & Swagger ────────────────────
  console.log('\n── Phase 6: Enhancements ──');
  r = await request('GET', 'http://localhost:3000/api-docs/');
  check('Swagger UI is accessible', r.status === 200 || r.status === 301);

  // ─── SUMMARY ─────────────────────────────────────────────
  console.log('\n╔══════════════════════════════════════╗');
  console.log(`║  Results: ${passCount} passed, ${failCount} failed            ║`.substring(0, 43) + '║');
  console.log('╚══════════════════════════════════════╝');

  if (failures.length > 0) {
    console.log('\n❌ Failed checks:');
    failures.forEach(f => console.log(`  - ${f}`));
  } else {
    console.log('\n✅ All phases verified successfully!');
  }
}

run().catch(console.error);
