import { useState } from 'react'
import DebateForm from './components/DebateForm'
import DebateView from './components/DebateView'

function App() {
  const [debateId, setDebateId] = useState<string | null>(null)

  if (!debateId) {
    return <DebateForm onDebateCreated={(id) => setDebateId(id)} />
  }

  return <DebateView debateId={debateId} onNewDebate={() => setDebateId(null)} />
}

export default App
