import React, { useState } from 'react';
import axios from 'axios';

const Login = ({ setToken, onSwitchToRegister })  => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.post('http://localhost:8000/api/token/', {
        username,
        password,
      });
      const token = response.data.access;
      localStorage.setItem('token', token); // Save token to browser
      setToken(token); // Update state to show Dashboard
    } catch (error) {
      alert("Invalid Credentials");
    }
  };

  return (
    <div style={{ maxWidth: '400px', margin: '100px auto', padding: '20px', border: '1px solid #ddd', borderRadius: '12px' }}>
      <h2>LogiTrack Pro Login</h2>
      <form onSubmit={handleSubmit}>
        <input 
          type="text" placeholder="Username" 
          value={username} onChange={(e) => setUsername(e.target.value)}
          style={{ width: '100%', marginBottom: '10px', padding: '8px' }}
        />
        <input 
          type="password" placeholder="Password" 
          value={password} onChange={(e) => setPassword(e.target.value)}
          style={{ width: '100%', marginBottom: '10px', padding: '8px' }}
        />
        <button type="submit" style={{ width: '100%', padding: '10px', background: '#2563eb', color: 'white', border: 'none', borderRadius: '6px' }}>
          Login
        </button>
      </form>

      <p style={{ marginTop: '20px' }}>
        New to LogiTrack? 
        <button 
            type="button" 
            onClick={onSwitchToRegister} 
            style={{ background: 'none', border: 'none', color: 'blue', cursor: 'pointer', textDecoration: 'underline' }}
        >
            Create an account
        </button>
    </p>
    </div>
  );
};

export default Login;