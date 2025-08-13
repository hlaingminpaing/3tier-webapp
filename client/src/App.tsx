import { useEffect, useState, FormEvent } from 'react';
import axios from 'axios';

interface User {
  id: number;
  name: string;
  email: string;
}

function App() {
  const [users, setUsers] = useState<User[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');

  const apiBaseUrl = 'http://localhost:3001';

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const response = await axios.get(`${apiBaseUrl}/api/users`);
        setUsers(response.data);
      } catch (err) {
        setError('Failed to fetch users. Make sure the API server is running.');
        console.error(err);
      }
    };

    fetchUsers();
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const response = await axios.post(`${apiBaseUrl}/api/users`, { name, email });
      setUsers([...users, response.data]);
      setName('');
      setEmail('');
    } catch (err) {
      setError('Failed to create user.');
      console.error(err);
    }
  };

  return (
    <div className="App">
      <header className="App-header">
        <h1>User Management</h1>
      </header>

      <div className="form-container">
        <h2>Add New User</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="name">Name:</label>
            <input
              id="name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="email">Email:</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <button type="submit">Add User</button>
        </form>
      </div>

      {error && <p className="error">{error}</p>}

      <div className="user-list-container">
        <h2>User List</h2>
        <ul>
          {users.map((user) => (
            <li key={user.id}>
              {user.name} ({user.email})
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default App;
