require('dotenv').config();
const express = require('express');
const session = require('express-session');
const morgan = require('morgan');
const crypto = require('node:crypto');
const { ObjectId } = require('mongodb');
const { getDb } = require('./db');

const app = express();

app.use((req, res, next) => {
  req.visitTime = Date.now();
  console.log(`Request: ${req.method} ${req.url}`);
  next();
});

app.use(morgan('dev'));

app.use(express.json());
app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
}));
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return salt + ':' + hash;
}

function verifyPassword(password, stored) {
  const [salt, hash] = stored.split(':');
  const test = crypto.scryptSync(password, salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(test, 'hex'));
}

function requireLogin(req, res, next) {
  if (!req.session.userId) {
    return res.status(401).send('Please log in first');
  }
  next();
}

function requireRole(role) {
  return (req, res, next) => {
    if (!req.session.userId) {
      return res.status(401).send('Please log in first');
    }
    if (req.session.role !== role) {
      return res.status(403).send('You are not allowed to do this');
    }
    next();
  };
}

function requireToken(req, res, next) {
  if (req.headers['x-token'] === 'let-me-in') {
    next(); // token is good: move down the line
  } else {
    res.status(403).json({ error: 'Forbidden' }); // no next(): the line stops here
  }
}

app.get('/', (req, res) => {
  res.send('Welcome to Web Development II.');
});

app.get('/about', (req, res) => {
  res.send('This server was built by Arrie Thomas Jr for Web Development II, week 1.');
});

app.get('/week/1', (req, res) => {
  res.send('Week 1 covered Intro to Node and Express Foundations and how they work.');
});

app.get('/time', (req, res) => {
  res.send(new Date().toLocaleTimeString());
});

app.get('/search', (req, res) => {
  const q = req.query.q;
  res.send(`You searched for: ${q}`);
});

app.get('/greet', (req, res) => {
  const name = req.query.name || 'stranger';
  res.json({ message: `Hello, ${name}!` });
});

app.get('/users/:id', (req, res) => {
  res.json({ userId: req.params.id });
});

app.get('/visit', (req, res) => {
  res.json({ visitTime: req.visitTime });
});

app.get('/api/secret', requireToken, (req, res) => {
  res.json({ message: 'Welcome in' });
});

app.get('/boom', (req, res) => {
  throw new Error('Boom: demonstration failure');
});

app.get('/api/books', async (req, res, next) => {
  try {
    const db = await getDb();
    const books = await db.collection('books').find().toArray();
    res.json(books);
  } catch (err) { next(err); }
});

app.get('/api/books/:id', async (req, res) => {
  if (!ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ error: 'That is not a valid book id' });
  }
  const db = await getDb();
  const book = await db.collection('books').findOne({ _id: new ObjectId(req.params.id) });
  if (!book) return res.status(404).json({ error: 'Book not found' });
  res.json(book);
});

app.get('/signup', (req, res) => {
  res.send(`
    <form method="POST" action="/signup">
      <label>Name: <input type="text" name="name"></label>
      <label>Email: <input type="email" name="email"></label>
      <button type="submit">Sign up</button>
    </form>
 `);
});

app.post('/api/register', async (req, res, next) => {
  const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (!name || !password) {
    return res.status(400).json({ error: 'name and password are required' });
  }
  if (password.length < 8) {
    return res.status(400).json({ error: 'password must be at least 8 characters' });
  }

  try {
    const db = await getDb();
    const users = db.collection('users');

    if (await users.findOne({ name })) {
      return res.status(409).json({ error: 'That name is already taken' });
    }

    const role = 'student';
    await users.insertOne({ name, passwordHash: hashPassword(password), role });
    res.status(201).json({ name, role });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: 'That name is already taken' });
    }
    next(err);
  }
});

app.post('/api/login', async (req, res, next) => {
  const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  const fail = () => res.status(401).json({ error: 'Invalid name or password' });

  if (!name || !password) return fail();

  try {
    const db = await getDb();
    const user = await db.collection('users').findOne({ name });
    if (!user || !verifyPassword(password, user.passwordHash)) return fail();

    req.session.userId = user._id.toString();
    req.session.role = user.role;
    res.json({ name: user.name, role: user.role });
  } catch (err) { next(err); }
});

app.post('/api/logout', (req, res, next) => {
  req.session.destroy(err => {
    if (err) return next(err);
    res.clearCookie('connect.sid');
    res.status(204).end();
  });
});

app.post('/signup', (req, res) => {
  console.log(req.body);
  res.send(`Thanks for signing up, ${req.body.name}!`);
});

app.post('/api/books', requireLogin, async (req, res, next) => {
  const { errors, book } = validateBook(req.body);
  if (errors.length) return res.status(400).json({ error: errors.join('; ') });
  try {
    const db = await getDb();
    const result = await db.collection('books').insertOne(book);
    res.status(201).json({ _id: result.insertedId, ...book });
  } catch (err) {
    next(err);
  }
});

app.put('/api/books/:id', requireLogin, async (req, res, next) => {
  if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ error: 'That is not a valid book id' });
  const { errors, book } = validateBook(req.body);
  if (errors.length) return res.status(400).json({ error: errors.join('; ') });
  try {
    const db = await getDb();
    const result = await db.collection('books').updateOne(
      { _id: new ObjectId(req.params.id) },
      { $set: book }
    );
    if (result.matchedCount === 0) return res.status(404).json({ error: 'Book not found' });
    res.json({ _id: req.params.id, ...book });
  } catch (err) { next(err); }
});

app.delete('/api/books/:id', requireRole('instructor'), async (req, res, next) => {
  if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ error: 'That is not a valid book id' });
  try {
    const db = await getDb();
    const result = await db.collection('books').deleteOne({ _id: new ObjectId(req.params.id) });
    if (result.deletedCount === 0) return res.status(404).json({ error: 'Book not found' });
    res.status(204).end();
  } catch (err) { next(err); }
});

function validateBook(body) {
  const errors = [];
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const author = typeof body.author === 'string' ? body.author.trim() : '';
  if (!title) errors.push('title is required');
  if (!author) errors.push('author is required');
  let year = null;
  if (body.year !== undefined && body.year !== null && body.year !== '') {
    year = Number(body.year);
    if (!Number.isInteger(year) || year < 0 || year > 2100) {
      errors.push('year must be a whole number between 0 and 2100');
    }
  }
  return { errors, book: { title, author, year } };
}

app.get('/parse', (req, res) => {
  console.log(req.query.data);
  try {
    const data = JSON.parse(req.query.data);
    res.send('Parsed OK: ' + JSON.stringify(data));
  } catch (err) {
    res.send('Apologies for the inconvenience: ' + err.message);
  }
});

app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body is not valid JSON' });
  }
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

async function seedInstructor() {
  const db = await getDb();
  const users = db.collection('users');
  const name = typeof process.env.INSTRUCTOR_NAME === 'string'
    ? process.env.INSTRUCTOR_NAME.trim()
    : '';
  const password = process.env.INSTRUCTOR_PASSWORD;

  if (!name) throw new Error('INSTRUCTOR_NAME is required');
  if (typeof password !== 'string' || password.length < 8) {
    throw new Error('INSTRUCTOR_PASSWORD must be at least 8 characters');
  }

  const existing = await users.findOne({ name });
  if (existing) {
    if (existing.role !== 'instructor') {
      await users.updateOne(
        { _id: existing._id },
        { $set: { role: 'instructor' } }
      );
      console.log(`Existing user "${name}" promoted to instructor`);
    }
    return;
  }

  await users.insertOne({
    name,
    passwordHash: hashPassword(password),
    role: 'instructor'
  });
  console.log(`Instructor "${name}" created`);
}

seedInstructor()
  .then(() => app.listen(3003, () => console.log('Server listening on http://localhost:3003')))
  .catch(err => {
    console.error('Instructor seed failed:', err.message);
    process.exitCode = 1;
  });
