# Weeks 3 and 4 Homework

Web Development II · Arrie Thomas Jr

An Express server that stores books in MongoDB, with register, login and
logout using sessions. Passwords are hashed, students can add and edit
books, and only the instructor can delete them.

This folder contains files from week 2 and (1) homework 3_4 answer sheet, (2) server.js (3) package.json and package-lock.json, (4) a .env.example file showing the names of my configuration values with placeholder values

## Run it

1. Make sure MongoDB is running.
2. Copy `.env.example` to `.env` and fill in your values.
3. Install the packages and start the server:

```bash
npm install
node server.js
```

The server runs at my localhost at http://localhost:3003.

## Main added routes

| Method | Path | Who |
|--------|------|-----|
| POST | `/api/register` | Anyone (creates a student) |
| POST | `/api/login` | Anyone |
| POST | `/api/logout` | Logged in |
| GET | `/api/books` | Anyone |
| POST | `/api/books` | Logged in |
| PUT | `/api/books/:id` | Logged in |
| DELETE | `/api/books/:id` | Instructor only |

My answers are in `week34-answers.docx`.