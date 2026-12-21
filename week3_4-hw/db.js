const { MongoClient } = require('mongodb');

const client = new MongoClient(process.env.MONGO_URI);
let dbPromise;

function getDb() {
  if (!dbPromise) {
    dbPromise = (async () => {
      await client.connect();
      const db = client.db(process.env.DB_NAME || 'library');
      await db.collection('users').createIndex({ name: 1 }, { unique: true });
      return db;
    })();
  }
  return dbPromise;
}

module.exports = { getDb };
