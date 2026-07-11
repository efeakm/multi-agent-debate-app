import DebateForm from './components/DebateForm'

function App() {
  return (
    <DebateForm
      onDebateCreated={(debateId, question) => {
        console.log('created debate:', debateId, question)
      }}
    />
  )
}

export default App
