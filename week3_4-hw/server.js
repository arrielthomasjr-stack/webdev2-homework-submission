require('dotenv').config();
const express = require('express');
const session = require('express-session');
const morgan = require('morgan');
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

app.post('/signup', (req, res) => {
  console.log(req.body);
  res.send(`Thanks for signing up, ${req.body.name}!`);
});

app.post('/api/books', async (req, res, next) => {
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

app.put('/api/books/:id', async (req, res, next) => {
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

app.delete('/api/books/:id', async (req, res, next) => {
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

app.listen(3003, (err) => {
  if (err) {
    console.error('Server failed to start:', err.message);
    return;
  }
  console.log('Server listening on http://localhost:3003');
});
