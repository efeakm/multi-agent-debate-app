import { useState } from 'react'
import DebateForm from './components/DebateForm'
import DebateView from './components/DebateView'
import LoginForm from './components/LoginForm'
import SignupForm from './components/SignupForm'
import Sidebar from './components/Sidebar'
import ThemeToggle from './components/ThemeToggle'
import { useAuth } from './context/AuthContext'
import { useDebateList } from './hooks/useDebateList'

type Screen = { name: 'form' } | { name: 'debate'; debateId: string }

function App() {
  const [screen, setScreen] = useState<Screen>({ name: 'form' })

  const { token, email, logout } = useAuth();
  const { debates, loading, refresh } = useDebateList();

  const [authView, setAuthView] = useState<'login' | 'signup'>('login');

  if (!token) {
    return (
      <>
        <ThemeToggle />
        {authView === 'login'
          ? <LoginForm onSwitchToSignup={() => setAuthView('signup')} />
          : <SignupForm onSwitchToLogin={() => setAuthView('login')} />}
      </>
    )
  }

  const goToForm = () => {
    setScreen({ name: 'form' })
    refresh()
  }

  const goToDebate = (debateId: string) => {
    setScreen({ name: 'debate', debateId })
    refresh()
  }

  return (
    <div className="flex min-h-screen">
      <ThemeToggle />
      <Sidebar
        debates={debates}
        loading={loading}
        activeDebateId={screen.name === 'debate' ? screen.debateId : null}
        email={email}
        onSelectDebate={goToDebate}
        onNewDebate={goToForm}
        onLogout={logout}
      />
      <div className="flex-1 min-w-0">
        {screen.name === 'form'
          ? <DebateForm onDebateCreated={(id) => goToDebate(id)} />
          : <DebateView key={screen.debateId} debateId={screen.debateId} onNewDebate={goToForm} />
        }
      </div>
    </div>
  )
}

export default App
