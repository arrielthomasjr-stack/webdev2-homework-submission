const express = require('express');
const morgan = require('morgan');
const booksRouter = require('./routes/books');
const app = express();

app.use((req, res, next) => {
  req.visitTime = Date.now();
  console.log(`Request: ${req.method} ${req.url}`);
  next();
});

app.use(morgan('dev'));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));
app.use('/api/books', booksRouter);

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

app.get('/boom', (req, res) => {
  throw new Error('Boom: demonstration failure');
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

app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

app.use((err, req, res, next) => {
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
