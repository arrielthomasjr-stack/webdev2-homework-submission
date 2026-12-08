const express = require('express');
const app = express();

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

app.use(express.urlencoded({ extended: true }));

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
