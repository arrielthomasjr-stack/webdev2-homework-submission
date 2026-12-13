let books = [];
const list = document.getElementById('book-list');
const form = document.getElementById('add-form');
const titleInput = document.getElementById('new-title');
const authorInput = document.getElementById('new-author');

fetch('/api/books')
  .then((res) => {
    if (!res.ok) throw new Error('Request failed: ' + res.status);
    return res.json();
  })
  .then((data) => {
    books = data;
    render();
  })
  .catch((err) => {
    console.error(err);
});

function render() {
  list.replaceChildren();
  books.forEach((b) => {
    const li = document.createElement('li');
    const strong = document.createElement('strong');
    strong.textContent = b.title;
    li.append(strong, ' by ' + b.author);
    list.append(li);
  });
}

form.addEventListener('submit', (e) => {
  e.preventDefault();

  const title = titleInput.value.trim();
  const author = authorInput.value.trim();
  if (!title || !author) return;

  fetch('/api/books', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: title, author: author })
  })
    .then((res) => {
      if (!res.ok) throw new Error('Add failed: ' + res.status);
      return res.json();
    })
    .then((book) => {
      books.push(book);
      render();
      titleInput.value = '';
      authorInput.value = '';
    })
    .catch((err) => console.error(err));
});
