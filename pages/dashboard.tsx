
import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';

interface User {
  _id: string;
  email: string;
  name: string;
}

interface Participant {
  userId: string;
  name: string;
}

interface Group {
  _id: string;
  name: string;
  participants: Participant[];
}

interface Expense {
  _id: string;
  description: string;
  amount: number;
  date: string;
  paidBy: { _id: string; name: string } | string;
  splitType: string;
}

const styles: { [key: string]: React.CSSProperties } = {
  container: {
    minHeight: '100vh',
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: 'white',
    padding: '20px 40px',
    boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: '24px',
    fontWeight: 'bold',
    color: '#1f2937',
    cursor: 'pointer',
  },
  welcome: {
    color: '#6b7280',
    fontSize: '14px',
  },
  logoutButton: {
    padding: '8px 16px',
    backgroundColor: '#ef4444',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
  },
  content: {
    padding: '40px',
    maxWidth: '800px',
    margin: '0 auto',
  },
  groupInput: {
    display: 'flex',
    gap: '10px',
    marginBottom: '20px',
  },
  input: {
    flex: 1,
    padding: '8px',
    border: '1px solid #d1d5db',
    borderRadius: '4px'
  },
  createButton: {
    padding: '8px 16px',
    backgroundColor: '#2563eb',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
  },
  groupItem: {
    background: 'white',
    padding: '16px',
    borderRadius: '6px',
    marginBottom: '8px',
    cursor: 'pointer',
    boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
  },
  placeholder: {
    color: '#6b7280',
  },
  backButton: {
    marginBottom: '20px',
    background: 'none',
    border: 'none',
    color: '#2563eb',
    cursor: 'pointer',
    textDecoration: 'underline',
  },
  section: {
    backgroundColor: 'white',
    padding: '20px',
    borderRadius: '8px',
    marginBottom: '20px',
    boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
  },
  label: {
    display: 'block',
    marginBottom: '4px',
    fontWeight: 500,
    fontSize: '14px',
  },
  expenseItem: {
    borderBottom: '1px solid #e5e7eb',
    padding: '10px 0',
    display: 'flex',
    justifyContent: 'space-between',
  },
  amount: {
    fontWeight: 'bold',
  },
  loadingContainer: {
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: '100vh',
    fontSize: '18px',
    color: '#555',
  },
  slowMessage: {
    marginTop: '10px',
    fontSize: '14px',
    color: '#eab308'
  }
};

export default function Dashboard() {
  const [user, setUser] = useState<User | null>(null);
  const [groups, setGroups] = useState<Group[]>([]);
  const [groupName, setGroupName] = useState('');

  // Loading States
  const [loading, setLoading] = useState(true);
  const [isSlow, setIsSlow] = useState(false);

  // Selected Group State
  const [selectedGroup, setSelectedGroup] = useState<Group | null>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);

  // Balance State
  const [balanceData, setBalanceData] = useState<{ users: any[], settlements: any[] } | null>(null);

  // Expense Form State
  const [desc, setDesc] = useState('');
  const [amount, setAmount] = useState('');

  const router = useRouter();

  // 1️⃣ Robust Auth Check
  useEffect(() => {
    let mounted = true;

    // Slow loading indicator timer
    const slowTimer = setTimeout(() => {
      if (mounted) setIsSlow(true);
    }, 2000); // Show "Connecting..." if > 2s

    async function checkAuth() {
      try {
        const res = await fetch('/api/auth/me');

        if (!res.ok) {
          throw new Error('Not authenticated');
        }

        const data = await res.json();

        if (mounted) {
          setUser(data.user);
        }
      } catch (error) {
        console.error('Auth check failed:', error);
        if (mounted) {
          router.push('/');
        }
      } finally {
        if (mounted) {
          setLoading(false);
          clearTimeout(slowTimer);
        }
      }
    }

    checkAuth();

    return () => {
      mounted = false;
      clearTimeout(slowTimer);
    };
  }, [router]);

  // 2️⃣ Fetch groups ONLY after user is set
  useEffect(() => {
    if (user) {
      fetchGroups();
    }
  }, [user]);

  // 3️⃣ Fetch expenses AND balances when group is selected
  useEffect(() => {
    if (selectedGroup) {
      fetchExpenses(selectedGroup._id);
      fetchBalances(selectedGroup._id);
    } else {
      setBalanceData(null);
      setExpenses([]);
    }
  }, [selectedGroup]);

  async function fetchGroups() {
    try {
      const res = await fetch('/api/groups');
      if (!res.ok) return; // Don't crash UI on failure
      const data = await res.json();
      setGroups(data);
    } catch (err) {
      console.error('Fetch groups error', err);
    }
  }

  async function fetchExpenses(groupId: string) {
    try {
      const res = await fetch(`/api/expenses?groupId=${groupId}`);
      if (!res.ok) return;
      const data = await res.json();
      setExpenses(data);
    } catch (err) {
      console.error('Fetch expenses error', err);
    }
  }

  async function fetchBalances(groupId: string) {
    try {
      const res = await fetch(`/api/groups/${groupId}/balances`);
      if (!res.ok) return;
      const data = await res.json();
      setBalanceData(data);
    } catch (err) {
      console.error('Fetch balances error', err);
    }
  }

  async function createGroup() {
    if (!groupName.trim()) return;

    try {
      const res = await fetch('/api/groups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: groupName.trim() }),
      });

      if (!res.ok) {
        alert('Failed to create group');
        return;
      }

      setGroupName('');
      fetchGroups();
    } catch (e) {
      console.error('Create group failed', e);
    }
  }

  async function handleCreateExpense(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedGroup || !user || !amount || !desc) return;

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) return;

    const payload = {
      groupId: selectedGroup._id,
      description: desc,
      amount: numAmount,
    };

    try {
      const res = await fetch('/api/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json();
        alert(err.error || 'Failed to create expense');
        return;
      }

      setDesc('');
      setAmount('');
      fetchExpenses(selectedGroup._id);
      fetchBalances(selectedGroup._id);
    } catch (err) {
      console.error(err);
      alert('Error creating expense');
    }
  }

  async function handleLogout() {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch (e) {
      console.error('Logout error', e);
    } finally {
      router.push('/');
    }
  }

  if (loading) {
    return (
      <div style={styles.loadingContainer}>
        <div>Loading Dashboard...</div>
        {isSlow && <div style={styles.slowMessage as React.CSSProperties}>Still connecting, please wait...</div>}
      </div>
    );
  }

  // Safety fallback if loading is done but auth failed (and redirect implies delay)
  if (!user) return null;

  return (
    <>
      <Head>
        <title>Dashboard - SplitMint</title>
      </Head>

      <main style={styles.container}>
        <header style={styles.header}>
          <div>
            <h1 style={styles.title} onClick={() => setSelectedGroup(null)}>SplitMint</h1>
            <p style={styles.welcome}>Welcome, {user.name}!</p>
          </div>
          <button onClick={handleLogout} style={styles.logoutButton}>
            Logout
          </button>
        </header>

        <div style={styles.content}>
          {selectedGroup ? (
            // GROUP VIEW
            <div>
              <button
                onClick={() => setSelectedGroup(null)}
                style={styles.backButton}
              >
                ← Back to Groups
              </button>

              <h2 style={{ marginBottom: '20px' }}>{selectedGroup.name}</h2>

              {/* Balances Section */}
              {balanceData && (
                <div style={styles.section}>
                  <h3>Balances</h3>
                  <div style={{ display: 'grid', gap: '20px', gridTemplateColumns: '1fr 1fr' }}>
                    {/* User Summary */}
                    <div>
                      <h4 style={{ marginBottom: '10px' }}>Members</h4>
                      {balanceData.users.map((u: any) => (
                        <div key={u.userId} style={{
                          padding: '8px',
                          borderBottom: '1px solid #eee',
                          display: 'flex',
                          justifyContent: 'space-between'
                        }}>
                          <span>{u.name}</span>
                          <span style={{
                            fontWeight: 'bold',
                            color: u.balance >= 0 ? '#10b981' : '#ef4444'
                          }}>
                            {u.balance >= 0 ? `Gets $${u.balance}` : `Owes $${Math.abs(u.balance)}`}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Settlements */}
                    <div>
                      <h4 style={{ marginBottom: '10px' }}>Settlement Plan</h4>
                      {balanceData.settlements.length === 0 ? (
                        <p style={{ color: '#888' }}>All settled up!</p>
                      ) : (
                        balanceData.settlements.map((s: any, idx: number) => (
                          <div key={idx} style={{
                            padding: '8px',
                            background: '#eff6ff',
                            marginBottom: '5px',
                            borderRadius: '4px',
                            fontSize: '14px'
                          }}>
                            <strong>{s.from}</strong> pays <strong>{s.to}</strong> <span style={{ color: '#2563eb', fontWeight: 'bold' }}>${s.amount}</span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Create Expense Form */}
              <div style={styles.section}>
                <h3>Add Expense</h3>
                <form onSubmit={handleCreateExpense} style={{ display: 'flex', gap: '10px', alignItems: 'flex-end' }}>
                  <div style={{ flex: 2 }}>
                    <label style={styles.label}>Description</label>
                    <input
                      style={{ ...styles.input, width: '100%' }}
                      value={desc}
                      onChange={e => setDesc(e.target.value)}
                      placeholder="e.g. Dinner"
                      required
                    />
                  </div>
                  <div style={{ flex: 1 }}>
                    <label style={styles.label}>Amount</label>
                    <input
                      type="number"
                      step="0.01"
                      style={{ ...styles.input, width: '100%' }}
                      value={amount}
                      onChange={e => setAmount(e.target.value)}
                      placeholder="0.00"
                      required
                    />
                  </div>
                  <button type="submit" style={styles.createButton}>Add</button>
                </form>
              </div>

              {/* Expense List */}
              <div style={styles.section}>
                <h3>Expenses</h3>
                {expenses.length === 0 ? (
                  <p style={styles.placeholder}>No expenses yet.</p>
                ) : (
                  <div>
                    {expenses.map(exp => (
                      <div key={exp._id} style={styles.expenseItem}>
                        <div>
                          <strong>{exp.description}</strong>
                          <div style={{ fontSize: '12px', color: '#666' }}>
                            Paid by {typeof exp.paidBy === 'object' ? exp.paidBy.name : 'Unknown'}
                          </div>
                        </div>
                        <div style={styles.amount}>
                          ${exp.amount.toFixed(2)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            // DASHBOARD VIEW (List Groups)
            <>
              <h2>Your Groups</h2>

              <div style={styles.groupInput}>
                <input
                  placeholder="Enter group name"
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  style={styles.input}
                />
                <button onClick={createGroup} style={styles.createButton}>
                  Create Group
                </button>
              </div>

              {groups.length === 0 ? (
                <p style={styles.placeholder}>No groups yet. Create one!</p>
              ) : (
                <ul>
                  {groups.map((group) => (
                    <li
                      key={group._id}
                      style={styles.groupItem}
                      onClick={() => setSelectedGroup(group)}
                    >
                      <strong>{group.name}</strong>
                      <span style={{ float: 'right', fontSize: '12px', color: '#888' }}>
                        {group.participants?.length || 0} members
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
      </main>
    </>
  );
}
