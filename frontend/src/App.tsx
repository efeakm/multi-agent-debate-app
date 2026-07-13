import { useState } from 'react'
import DebateForm from './components/DebateForm'
import DebateView from './components/DebateView'
import LoginForm from './components/LoginForm'
import SignupForm from './components/SignupForm'
import { useAuth } from './context/AuthContext'

function App() {
  const [debateId, setDebateId] = useState<string | null>(null)

  const { token, logout } = useAuth();

  const [authView, setAuthView] = useState<'login' | 'signup'>('login');

  if (!token) {
    return authView === 'login'
      ? <LoginForm onSwitchToSignup={() => setAuthView('signup')} />
      : <SignupForm onSwitchToLogin={() => setAuthView('login')} />
  }

  return (
    <div>
      <header className="flex justify-end p-4">
        <button
          onClick={logout}
          className="text-sm text-ink-faint underline hover:text-ink transition-colors"
          >Log out
        </button>
      </header>

    {!debateId
      ? <DebateForm onDebateCreated={(id) => setDebateId(id)} />
      : <DebateView debateId={debateId} onNewDebate={() => setDebateId(null)} />
    }
    </div>
  )
}

export default App
