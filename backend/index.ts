// @ts-nocheck
import express from 'express';
import cors from 'cors';
import { z } from 'zod';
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

// In-Memory Database for expenses
let expensesStore: any[] = [];

// Pre-fill with some demo data so the dashboard isn't empty on load
expensesStore.push(
  {
    id: crypto.randomUUID(),
    userId: DEMO_USER.id,
    amount: 12500, // ₹125.00
    category: 'Food & Dining',
    description: 'Coffee and snacks',
    date: new Date().toISOString(),
    createdAt: new Date().toISOString()
  },
  {
    id: crypto.randomUUID(),
    userId: DEMO_USER.id,
    amount: 54000, // ₹540.00
    category: 'Transportation',
    description: 'Uber ride',
    date: new Date(Date.now() - 86400000).toISOString(),
    createdAt: new Date().toISOString()
  }
);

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
      const existing = expensesStore.find(e => e.idempotencyKey === idempotencyKey);
      if (existing) {
        return res.status(200).json(existing);
      }
    }

    const data = expenseSchema.parse(req.body);
    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    const userId = req.user.id;

    const newExpense = {
      id,
      amount: data.amount,
      category: data.category,
      description: data.description || '',
      date: data.date,
      createdAt,
      idempotencyKey: idempotencyKey || null,
      userId
    };

    expensesStore.push(newExpense);
    res.status(201).json(newExpense);

  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors });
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

    const index = expensesStore.findIndex(e => e.id === expenseId && e.userId === userId);
    if (index === -1) {
      return res.status(404).json({ error: 'Expense not found' });
    }

    expensesStore[index] = {
      ...expensesStore[index],
      amount: data.amount,
      category: data.category,
      description: data.description || '',
      date: data.date
    };

    res.status(200).json(expensesStore[index]);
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

    const index = expensesStore.findIndex(e => e.id === expenseId && e.userId === userId);
    if (index === -1) {
      return res.status(404).json({ error: 'Expense not found' });
    }

    expensesStore.splice(index, 1);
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

    let filtered = expensesStore.filter(e => e.userId === userId);

    if (category) {
      filtered = filtered.filter(e => e.category === category);
    }

    if (search) {
      const s = (search as string).toLowerCase();
      filtered = filtered.filter(e => 
        e.description.toLowerCase().includes(s) || 
        e.category.toLowerCase().includes(s)
      );
    }

    filtered.sort((a, b) => {
      const dateA = new Date(a.date).getTime();
      const dateB = new Date(b.date).getTime();
      return sort === 'date_asc' ? dateA - dateB : dateB - dateA;
    });

    res.json(filtered);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
