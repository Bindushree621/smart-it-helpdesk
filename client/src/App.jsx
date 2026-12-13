import { useState } from 'react';
import Login from './Login.jsx';
import Tickets from './Tickets.jsx';
import Stats from './Stats.jsx';

export default function App() {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('user') || 'null'));

  const signIn = ({ token, user }) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
    setUser(user);
  };
  const signOut = () => { localStorage.clear(); setUser(null); };

  if (!user) return <Login onSignIn={signIn} />;
  const staff = user.role !== 'employee';
  return (
    <div className="shell">
      <header className="top">
        <h1>IT Help Desk</h1>
        <div>
          <span className="who">{user.name} ({user.role})</span>
          <button className="ghost" onClick={signOut}>Sign out</button>
        </div>
      </header>
      <main>
        {staff && <Stats />}
        <Tickets user={user} />
      </main>
    </div>
  );
}
