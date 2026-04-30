// @ts-nocheck
import express from 'express';
import cors from 'cors';
import { z } from 'zod';
import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';

const app = express();
app.use(cors());
app.use(express.json());

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-fenmo-key-123';
const DEMO_USER = {
  id: 'user-demo-123',
  email: 'demo@fenmo.com',
  password: 'password123',
  name: 'Demo User'
};

const expenseSchema = z.object({
  amount: z.number().int().nonnegative(),
  category: z.string().min(1),
  description: z.string().optional().default(""),
  date: z.string().datetime()
});

let db: any;
(async () => {
  db = await open({
    filename: './database.sqlite',
    driver: sqlite3.Database
  });

  await db.exec(`
    CREATE TABLE IF NOT EXISTS expenses (
      id TEXT PRIMARY KEY,
      amount INTEGER NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      date TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      idempotencyKey TEXT UNIQUE
    );
  `);

  try {
    await db.exec(`ALTER TABLE expenses ADD COLUMN userId TEXT DEFAULT 'user-demo-123';`);
  } catch (err) {
  }
})();

app.post('/login', (req, res) => {
  const { email, password } = req.body;
  
  if (email === DEMO_USER.email && password === DEMO_USER.password) {
    const token = jwt.sign(
      { id: DEMO_USER.id, name: DEMO_USER.name, email: DEMO_USER.email }, 
      JWT_SECRET, 
      { expiresIn: '24h' }
    );
    return res.json({ token, user: { name: DEMO_USER.name, email: DEMO_USER.email } });
  }

  return res.status(401).json({ error: 'Invalid credentials. Use demo@fenmo.com / password123' });
});

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return res.status(401).json({ error: 'Access denied. No token provided.' });

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: 'Invalid or expired token.' });
    req.user = user;
    next();
  });
};

app.post('/expenses', authenticateToken, async (req, res) => {
  try {
    const idempotencyKey = req.headers['idempotency-key'] as string | undefined;

    if (idempotencyKey) {
      const existing = await db.get('SELECT * FROM expenses WHERE idempotencyKey = ?', [idempotencyKey]);
      if (existing) {
        return res.status(200).json(existing);
      }
    }

    const data = expenseSchema.parse(req.body);
    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    const userId = req.user.id;

    await db.run(
      'INSERT INTO expenses (id, amount, category, description, date, createdAt, idempotencyKey, userId) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [id, data.amount, data.category, data.description || '', data.date, createdAt, idempotencyKey || null, userId]
    );

    const expense = await db.get('SELECT * FROM expenses WHERE id = ?', [id]);
    res.status(201).json(expense);

  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors });
    }
    if (error.code === 'SQLITE_CONSTRAINT') {
      const idempotencyKey = req.headers['idempotency-key'] as string;
      const existing = await db.get('SELECT * FROM expenses WHERE idempotencyKey = ?', [idempotencyKey]);
      if (existing) {
        return res.status(200).json(existing);
      }
    }
    console.error(error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

app.put('/expenses/:id', authenticateToken, async (req, res) => {
  try {
    const data = expenseSchema.parse(req.body);
    const expenseId = req.params.id;
    const userId = req.user.id;

    const existing = await db.get('SELECT * FROM expenses WHERE id = ? AND userId = ?', [expenseId, userId]);
    if (!existing) {
      return res.status(404).json({ error: 'Expense not found' });
    }

    await db.run(
      'UPDATE expenses SET amount = ?, category = ?, description = ?, date = ? WHERE id = ? AND userId = ?',
      [data.amount, data.category, data.description || '', data.date, expenseId, userId]
    );

    const updated = await db.get('SELECT * FROM expenses WHERE id = ?', [expenseId]);
    res.status(200).json(updated);
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors });
    }
    console.error(error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

app.delete('/expenses/:id', authenticateToken, async (req, res) => {
  try {
    const expenseId = req.params.id;
    const userId = req.user.id;

    const existing = await db.get('SELECT * FROM expenses WHERE id = ? AND userId = ?', [expenseId, userId]);
    if (!existing) {
      return res.status(404).json({ error: 'Expense not found' });
    }

    await db.run('DELETE FROM expenses WHERE id = ? AND userId = ?', [expenseId, userId]);
    res.status(200).json({ message: 'Deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

app.get('/expenses', authenticateToken, async (req, res) => {
  try {
    const { category, sort, search } = req.query;
    const userId = req.user.id;

    let query = 'SELECT * FROM expenses WHERE userId = ?';
    const params: any[] = [userId];

    if (category) {
      query += ' AND category = ?';
      params.push(category);
    }

    if (search) {
      query += ' AND (description LIKE ? OR category LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    if (sort === 'date_asc') {
      query += ' ORDER BY date ASC';
    } else {
      query += ' ORDER BY date DESC';
    }

    const expenses = await db.all(query, params);
    res.json(expenses);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
