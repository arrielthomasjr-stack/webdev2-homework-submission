const express = require('express');
const morgan = require('morgan');
const app = express();

app.use((req, res, next) => {
  req.visitTime = Date.now();
  console.log(`Request: ${req.method} ${req.url}`);
  next();
});

app.use(morgan('dev'));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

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
  res.json({message: `Hello, ${name}!` });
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

let books = [
  { id: 1, title: 'Dune', author: 'Frank Herbert' },
  { id: 2, title: 'Emma', author: 'Jane Austen' }
];
let nextId = 3;

app.get('/api/books', (req, res) => {
  res.json(books);
});

app.get('/api/books/:id', (req, res) => {
  const book = books.find((b) => b.id === Number(req.params.id));
  if (!book) return res.status(404).json({ error: 'Book not found' });
  res.json(book);
});

app.post('/api/books', (req, res) => {
  const book = { id: nextId++, title: req.body.title, author: req.body.author };
  books.push(book);
  res.status(201).json(book);
});

app.put('/api/books/:id', (req, res) => {
  const book = books.find((b) => b.id === Number(req.params.id));
  if (!book) return res.status(404).json({ error: 'Book not found' });
  book.title = req.body.title;
  book.author = req.body.author;
  res.json(book);
});

app.delete('/api/books/:id', (req, res) => {
  const i = books.findIndex((b) => b.id === Number(req.params.id));
  if (i === -1) return res.status(404).json({ error: 'Book not found' });
  books.splice(i, 1);
  res.status(204).send();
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

app.get('/parse', (req, res) => {
  console.log(req.query.data);
  try {
    const data = JSON.parse(req.query.data);
    res.send('Parsed OK: ' + JSON.stringify(data));
 } catch (err) {
   res.send('Apologies: ' + err.message);
 } 
});
  
app.listen(3003, () => {
  console.log('Server listening on http://localhost:3003');
});
