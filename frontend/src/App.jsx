import { useState, useEffect, useMemo, useRef } from 'react';
import { BrowserRouter, Routes, Route, NavLink, useNavigate, Navigate } from 'react-router-dom';
import { 
  PlusCircle, 
  Wallet, 
  TrendingUp, 
  PieChart as PieChartIcon, 
  Calendar,
  Tag,
  AlignLeft,
  DollarSign,
  LayoutDashboard,
  CheckCircle2,
  ArrowRight,
  LogOut,
  Search,
  Lock,
  Download,
  Trash2,
  Edit3,
  X,
  Activity
} from 'lucide-react';
import {
  PieChart, Pie, Cell, Tooltip as RechartsTooltip, ResponsiveContainer,
  AreaChart, Area, XAxis, YAxis, CartesianGrid
} from 'recharts';
import './App.css';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

const CATEGORIES = [
  'Food & Dining',
  'Transportation',
  'Housing & Utilities',
  'Entertainment',
  'Shopping',
  'Health & Wellness',
  'Travel',
  'Other'
];

const COLORS = ['#3b82f6', '#d97706', '#15803d', '#b91c1c', '#0369a1', '#7e22ce', '#c026d3', '#0f766e'];

const formatCurrency = (cents) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2
  }).format(cents / 100);
};

const formatDate = (isoString) => {
  return new Date(isoString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
};

// --------------------------------------------------------
// Login Component
// --------------------------------------------------------
function Login({ onLogin }) {
  const [email, setEmail] = useState('demo@fenmo.com');
  const [password, setPassword] = useState('password123');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to login');
      onLogin(data.token, data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-split-container card">
        <div className="login-left-panel">
          <div className="login-brand">
            <Wallet className="logo-icon-large" size={40} />
            <h1>Fenmo</h1>
          </div>
          <div className="login-features">
            <h2>Master your finances.</h2>
            <p>Fenmo provides professional-grade tools to track, analyze, and optimize your spending with ease.</p>
            <ul className="feature-list">
              <li><CheckCircle2 size={20} className="feature-icon" /> Real-time analytics & tracking</li>
              <li><CheckCircle2 size={20} className="feature-icon" /> Secure, private, and fast</li>
              <li><CheckCircle2 size={20} className="feature-icon" /> Premium visualization charts</li>
            </ul>
          </div>
        </div>
        
        <div className="login-right-panel">
          <div className="login-header">
            <h3>Welcome Back</h3>
            <p>Please log in to your account</p>
          </div>
          
          {error && <div className="error-message">{error}</div>}

          <div className="demo-hint">
            <strong>Demo Credentials</strong><br/>
            Email: demo@fenmo.com<br/>
            Pass: password123
          </div>

          <form onSubmit={handleSubmit} className="expense-form nice-form">
            <div className="form-group">
              <label className="form-label">Email</label>
              <input 
                type="email" 
                className="form-input" 
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Password</label>
              <input 
                type="password" 
                className="form-input" 
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="btn-primary btn-large" disabled={loading}>
              {loading ? 'Authenticating...' : <><Lock size={18} /> Secure Login</>}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

// --------------------------------------------------------
// Dashboard Component
// --------------------------------------------------------
function Dashboard({ expenses, loading, error, fetchExpenses, token }) {
  const [filterCategory, setFilterCategory] = useState('');
  const [sortOrder, setSortOrder] = useState('date_desc');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Edit State
  const [editingExpense, setEditingExpense] = useState(null);
  const [editAmount, setEditAmount] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editDate, setEditDate] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (editingExpense) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => { document.body.style.overflow = 'unset'; };
  }, [editingExpense]);

  const stats = useMemo(() => {
    let total = 0;
    let thisMonth = 0;
    const categoryTotals = {};

    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    expenses.forEach(exp => {
      total += exp.amount;
      const expDate = new Date(exp.date);
      if (expDate.getMonth() === currentMonth && expDate.getFullYear() === currentYear) {
        thisMonth += exp.amount;
      }
      categoryTotals[exp.category] = (categoryTotals[exp.category] || 0) + exp.amount;
    });

    let topCategory = 'None';
    let topCategoryAmount = 0;
    for (const [cat, amt] of Object.entries(categoryTotals)) {
      if (amt > topCategoryAmount) {
        topCategoryAmount = amt;
        topCategory = cat;
      }
    }

    return { total, thisMonth, topCategory, topCategoryAmount, txCount: expenses.length };
  }, [expenses]);

  const pieData = useMemo(() => {
    const categoryTotals = {};
    expenses.forEach(exp => {
      categoryTotals[exp.category] = (categoryTotals[exp.category] || 0) + (exp.amount / 100);
    });
    return Object.keys(categoryTotals)
      .map(name => ({ name, value: categoryTotals[name] }))
      .sort((a, b) => b.value - a.value);
  }, [expenses]);

  const areaData = useMemo(() => {
    const map = {};
    const sorted = [...expenses].sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    sorted.forEach(exp => {
      const d = new Date(exp.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      map[d] = (map[d] || 0) + (exp.amount / 100);
    });
    return Object.keys(map).map(date => ({ date, amount: map[date] }));
  }, [expenses]);

  const availableCategories = useMemo(() => {
    const cats = new Set(CATEGORIES);
    expenses.forEach(e => cats.add(e.category));
    return Array.from(cats).sort();
  }, [expenses]);

  const displayedExpenses = useMemo(() => {
    let filtered = expenses;
    if (filterCategory) {
      filtered = filtered.filter(e => e.category === filterCategory);
    }
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(e => 
        e.description.toLowerCase().includes(q) || 
        e.category.toLowerCase().includes(q)
      );
    }
    filtered = [...filtered].sort((a, b) => {
      const dateA = new Date(a.date).getTime();
      const dateB = new Date(b.date).getTime();
      return sortOrder === 'date_desc' ? dateB - dateA : dateA - dateB;
    });
    return filtered;
  }, [expenses, filterCategory, sortOrder, searchQuery]);

  const downloadCSV = () => {
    const headers = ['Date', 'Category', 'Description', 'Amount'];
    const csvContent = [
      headers.join(','),
      ...displayedExpenses.map(e => 
        `"${new Date(e.date).toLocaleDateString()}","${e.category}","${e.description}","${(e.amount / 100).toFixed(2)}"`
      )
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'expenses.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this expense?")) return;
    
    try {
      const res = await fetch(`${API_URL}/expenses/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Failed to delete expense');
      fetchExpenses(token);
    } catch (err) {
      alert(err.message);
    }
  };

  const startEdit = (expense) => {
    setEditingExpense(expense);
    setEditAmount((expense.amount / 100).toString());
    setEditCategory(expense.category);
    setEditDescription(expense.description);
    setEditDate(new Date(expense.date).toISOString().split('T')[0]);
  };

  const submitEdit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const parsedAmount = parseFloat(editAmount);
      if (isNaN(parsedAmount) || parsedAmount <= 0) throw new Error('Invalid amount');

      const payload = {
        amount: Math.round(parsedAmount * 100),
        category: editCategory,
        description: editDescription.trim(),
        date: new Date(editDate).toISOString()
      };

      const res = await fetch(`${API_URL}/expenses/${editingExpense.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      if (!res.ok) throw new Error('Failed to update expense');
      setEditingExpense(null);
      fetchExpenses(token);
    } catch (err) {
      alert(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="custom-tooltip">
          <p className="label">{`${label}`}</p>
          <p className="intro">{`Amount: ₹${payload[0].value.toFixed(2)}`}</p>
        </div>
      );
    }
    return null;
  };

  return (
    <>
      <div className="page-animate">
        <div className="dashboard-header">
        <div>
          <h2 className="page-title">Financial Overview</h2>
          <p className="page-subtitle">Track, analyze, and optimize your spending.</p>
        </div>
        <div className="header-actions">
          <button onClick={downloadCSV} className="btn-outline">
            <Download size={18} /> Export CSV
          </button>
          <NavLink to="/add" className="btn-primary">
            <PlusCircle size={18} /> Record Expense
          </NavLink>
        </div>
      </div>

      <section className="dashboard-stats">
        <div className="stat-card">
          <div className="stat-icon-wrapper primary">
            <Wallet className="stat-icon" />
          </div>
          <div className="stat-info">
            <p className="stat-label">Total Spent</p>
            <h3 className="stat-value">{formatCurrency(stats.total)}</h3>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon-wrapper success">
            <TrendingUp className="stat-icon" />
          </div>
          <div className="stat-info">
            <p className="stat-label">Spent This Month</p>
            <h3 className="stat-value">{formatCurrency(stats.thisMonth)}</h3>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon-wrapper warning">
            <PieChartIcon className="stat-icon" />
          </div>
          <div className="stat-info">
            <p className="stat-label">Top Category</p>
            <h3 className="stat-value category-value">{stats.topCategory}</h3>
            <p className="stat-subtext">{formatCurrency(stats.topCategoryAmount)}</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon-wrapper danger">
            <Activity className="stat-icon" />
          </div>
          <div className="stat-info">
            <p className="stat-label">Total Transactions</p>
            <h3 className="stat-value">{stats.txCount}</h3>
            <p className="stat-subtext">Expenses tracked</p>
          </div>
        </div>
      </section>

      <div className="card list-card">
        <div className="card-header list-header">
          <h2 className="card-title">Recent Transactions</h2>
          
          <div className="search-bar">
            <Search size={16} className="search-icon" />
            <input 
              type="text" 
              placeholder="Search descriptions..." 
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="search-input"
            />
          </div>

          <div className="expense-controls">
            <select 
              value={filterCategory} 
              onChange={e => setFilterCategory(e.target.value)}
              className="filter-select"
            >
              <option value="">All Categories</option>
              {availableCategories.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <select 
              value={sortOrder} 
              onChange={e => setSortOrder(e.target.value)}
              className="filter-select"
            >
              <option value="date_desc">Newest First</option>
              <option value="date_asc">Oldest First</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="loading-state">
            <div className="spinner"></div>
            <p>Loading transactions...</p>
          </div>
        ) : error ? (
          <div className="error-state">
            <p>{error}</p>
            <button onClick={() => fetchExpenses(token)} className="btn-outline">Try Again</button>
          </div>
        ) : displayedExpenses.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon-wrapper">
              <Wallet size={48} className="empty-icon" />
            </div>
            <h3>No expenses found</h3>
            <p>Looks like you haven't added any expenses yet or none match your filter.</p>
          </div>
        ) : (
          <div className="transactions-list">
            {displayedExpenses.slice(0, 8).map(expense => (
              <div className="transaction-item" key={expense.id}>
                <div className="tx-icon">
                  <Tag size={20} />
                </div>
                <div className="tx-details">
                  <div className="tx-title">{expense.category}</div>
                  <div className="tx-meta">
                    <span className="tx-date">{formatDate(expense.date)}</span>
                    {expense.description && (
                      <>
                        <span className="tx-dot">•</span>
                        <span className="tx-desc">{expense.description}</span>
                      </>
                    )}
                  </div>
                </div>
                <div className="tx-amount negative">
                  {formatCurrency(expense.amount)}
                </div>
                <div className="tx-actions">
                  <button onClick={() => startEdit(expense)} className="action-btn edit-btn" title="Edit">
                    <Edit3 size={16} />
                  </button>
                  <button onClick={() => handleDelete(expense.id)} className="action-btn delete-btn" title="Delete">
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="charts-grid">
        <div className="card chart-card flex-2">
          <div className="card-header">
            <h2 className="card-title">Spending Trends</h2>
          </div>
          <div className="card-body chart-container">
            {areaData.length > 0 ? (
              <ResponsiveContainer width="100%" height={240}>
                <AreaChart data={areaData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#1e293b" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="#1e293b" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="date" tick={{fontSize: 12, fill: '#64748b'}} stroke="#e2e8f0" />
                  <YAxis tick={{fontSize: 12, fill: '#64748b'}} stroke="#e2e8f0" tickFormatter={(value) => `₹${value}`} />
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <RechartsTooltip content={<CustomTooltip />} />
                  <Area type="monotone" dataKey="amount" stroke="#1e293b" strokeWidth={4} fillOpacity={1} fill="url(#colorAmount)" activeDot={{ r: 6, fill: '#1e293b', stroke: '#fff', strokeWidth: 2 }} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="empty-chart">Not enough data to display trends.</div>
            )}
          </div>
        </div>

        <div className="card chart-card flex-1">
          <div className="card-header">
            <h2 className="card-title">Distribution</h2>
          </div>
          <div className="card-body chart-container">
             {pieData.length > 0 ? (
                <ResponsiveContainer width="100%" height={240}>
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={65}
                      outerRadius={85}
                      paddingAngle={4}
                      dataKey="value"
                      stroke="none"
                      cornerRadius={6}
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <text x="50%" y="50%" textAnchor="middle" dominantBaseline="middle">
                      <tspan x="50%" dy="-0.5em" fontSize="14" fill="#64748b" fontWeight="600">Total Spent</tspan>
                      <tspan x="50%" dy="1.5em" fontSize="22" fill="#0f172a" fontWeight="800">₹{stats.total > 0 ? (stats.total / 100).toFixed(0) : 0}</tspan>
                    </text>
                    <RechartsTooltip 
                      formatter={(value) => `₹${value.toFixed(2)}`} 
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 25px rgba(0, 0, 0, 0.1)', fontWeight: 'bold' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
             ) : (
                <div className="empty-chart">Not enough data to display distribution.</div>
             )}
             {pieData.length > 0 && (
               <div className="pie-legend">
                 {pieData.slice(0,4).map((entry, idx) => (
                   <div key={entry.name} className="legend-item">
                     <span className="legend-dot" style={{ backgroundColor: COLORS[idx % COLORS.length] }}></span>
                     <span className="legend-name">{entry.name}</span>
                   </div>
                 ))}
               </div>
             )}
          </div>
        </div>
      </div>
      </div>
      
      {editingExpense && (
        <div className="modal-overlay">
          <div className="modal-content card">
            <div className="modal-header">
              <h3>Edit Expense</h3>
              <button onClick={() => setEditingExpense(null)} className="close-btn"><X size={20} /></button>
            </div>
            <div className="modal-body">
              <form onSubmit={submitEdit} className="nice-form">
                <div className="form-group nice-amount-group">
                  <label className="form-label">Amount</label>
                  <div className="nice-amount-input-wrapper">
                    <span className="currency-symbol">₹</span>
                    <input 
                      type="number" step="0.01" min="0" required
                      value={editAmount} onChange={e => setEditAmount(e.target.value)}
                      className="form-input nice-amount-input"
                    />
                  </div>
                </div>
                <div className="form-grid-2">
                  <div className="form-group">
                    <label className="form-label">Category</label>
                    <select value={editCategory} onChange={e => setEditCategory(e.target.value)} required className="form-input">
                      {CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date</label>
                    <input type="date" value={editDate} onChange={e => setEditDate(e.target.value)} required className="form-input" />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <input type="text" value={editDescription} onChange={e => setEditDescription(e.target.value)} className="form-input" />
                </div>
                <div className="modal-actions">
                  <button type="button" onClick={() => setEditingExpense(null)} className="btn-outline">Cancel</button>
                  <button type="submit" className="btn-primary" disabled={isSubmitting}>
                    {isSubmitting ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// --------------------------------------------------------
// Add Expense Component
// --------------------------------------------------------
function AddExpense({ fetchExpenses, token }) {
  const navigate = useNavigate();
  const [amountVal, setAmountVal] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [success, setSuccess] = useState(false);

  const idempotencyKeyRef = useRef(crypto.randomUUID());

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    setSubmitError(null);
    setSubmitting(true);

    const parsedAmount = parseFloat(amountVal);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setSubmitError('Please enter a valid positive amount.');
      setSubmitting(false);
      return;
    }

    const payload = {
      amount: Math.round(parsedAmount * 100), 
      category,
      description: description.trim(),
      date: new Date(date).toISOString()
    };

    try {
      const res = await fetch(`${API_URL}/expenses`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': idempotencyKeyRef.current,
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to add expense');
      }

      setAmountVal('');
      setCategory(CATEGORIES[0]);
      setDescription('');
      setDate(new Date().toISOString().split('T')[0]);
      idempotencyKeyRef.current = crypto.randomUUID();
      
      await fetchExpenses(token);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 4000);

    } catch (err) {
      setSubmitError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-animate add-expense-page">
      <div className="add-expense-container">
        <div className="card form-container-card">
          <div className="card-header centered-header">
            <div className="icon-badge">
              <PlusCircle className="badge-icon" />
            </div>
            <h2 className="card-title">Record a New Expense</h2>
            <p className="card-subtitle">Keep track of where your money goes.</p>
          </div>
          
          <div className="card-body">
            {success ? (
              <div className="success-state">
                <CheckCircle2 size={64} className="success-icon" />
                <h3>Expense Added Successfully!</h3>
                <p>Your transaction has been securely recorded.</p>
                <div className="success-actions">
                  <button onClick={() => setSuccess(false)} className="btn-outline">Add Another</button>
                  <button onClick={() => navigate('/')} className="btn-primary">
                    Go to Dashboard <ArrowRight size={16} />
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="expense-form nice-form">
                {submitError && <div className="error-message">{submitError}</div>}
                
                <div className="form-group nice-amount-group">
                  <label className="form-label">
                    <DollarSign size={16} /> Amount
                  </label>
                  <div className="nice-amount-input-wrapper">
                    <span className="currency-symbol">₹</span>
                    <input 
                      type="number" 
                      step="0.01" 
                      min="0"
                      value={amountVal} 
                      onChange={e => setAmountVal(e.target.value)} 
                      required 
                      placeholder="0.00"
                      className="form-input nice-amount-input"
                    />
                  </div>
                </div>

                <div className="form-grid-2">
                  <div className="form-group">
                    <label className="form-label">
                      <Tag size={16} /> Category
                    </label>
                    <select 
                      value={category} 
                      onChange={e => setCategory(e.target.value)} 
                      required
                      className="form-input"
                    >
                      {CATEGORIES.map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>
                  
                  <div className="form-group">
                    <label className="form-label">
                      <Calendar size={16} /> Date
                    </label>
                    <input 
                      type="date" 
                      value={date} 
                      onChange={e => setDate(e.target.value)} 
                      required 
                      className="form-input"
                    />
                  </div>
                </div>
                
                <div className="form-group">
                  <label className="form-label">
                    <AlignLeft size={16} /> Optional Note
                  </label>
                  <input 
                    type="text" 
                    value={description} 
                    onChange={e => setDescription(e.target.value)} 
                    placeholder="e.g. Lunch with friends"
                    className="form-input"
                  />
                </div>
                
                <button type="submit" className="btn-primary btn-large" disabled={submitting}>
                  {submitting ? 'Processing...' : 'Save Expense'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// --------------------------------------------------------
// Protected Route Wrapper
// --------------------------------------------------------
function ProtectedRoute({ children, token }) {
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

// --------------------------------------------------------
// App Shell / Layout
// --------------------------------------------------------
function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || null);
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('user')) || null);
  
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchExpenses = async (currentToken) => {
    if (!currentToken) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_URL}/expenses?sort=date_desc`, {
        headers: {
          'Authorization': `Bearer ${currentToken}`
        }
      });
      if (!res.ok) {
        if (res.status === 401 || res.status === 403) {
          handleLogout();
          throw new Error('Session expired');
        }
        throw new Error('Failed to fetch expenses');
      }
      const data = await res.json();
      setExpenses(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchExpenses(token);
    }
  }, [token]);

  const handleLogin = (newToken, newUser) => {
    setToken(newToken);
    setUser(newUser);
    localStorage.setItem('token', newToken);
    localStorage.setItem('user', JSON.stringify(newUser));
  };

  const handleLogout = () => {
    setToken(null);
    setUser(null);
    setExpenses([]);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  };

  return (
    <BrowserRouter>
      <div className="app-layout">
        <nav className="navbar">
          <div className="container nav-content">
            <div className="logo">
              <Wallet className="logo-icon" />
              <h1>Fenmo</h1>
            </div>
            
            {token && (
              <>
                <div className="nav-links">
                  <NavLink 
                    to="/" 
                    className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}
                  >
                    <LayoutDashboard size={18} /> Dashboard
                  </NavLink>
                  <NavLink 
                    to="/add" 
                    className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}
                  >
                    <PlusCircle size={18} /> Add Expense
                  </NavLink>
                </div>
                
                <div className="nav-profile">
                  <span className="user-name">{user?.name}</span>
                  <img src={`https://ui-avatars.com/api/?name=${user?.name || 'User'}&background=1e293b&color=fff`} alt="User" className="avatar" />
                  <button onClick={handleLogout} className="logout-btn" title="Logout">
                    <LogOut size={18} />
                  </button>
                </div>
              </>
            )}
          </div>
        </nav>

        <main className="container main-content">
          <Routes>
            <Route 
              path="/login" 
              element={token ? <Navigate to="/" replace /> : <Login onLogin={handleLogin} />} 
            />
            <Route 
              path="/" 
              element={
                <ProtectedRoute token={token}>
                  <Dashboard 
                    expenses={expenses} 
                    loading={loading} 
                    error={error} 
                    fetchExpenses={fetchExpenses}
                    token={token}
                  />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/add" 
              element={
                <ProtectedRoute token={token}>
                  <AddExpense fetchExpenses={fetchExpenses} token={token} />
                </ProtectedRoute>
              } 
            />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;
