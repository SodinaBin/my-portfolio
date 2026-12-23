import Navbar from './components/Navbar'
import Hero from './components/Hero'
import About from './components/About'
import Launch from './components/Launch'
import MissionControl from './components/MissionControl'
import Beyond from './components/Beyond'
import Contact from './components/Contact'
import StarField from './components/StarField'
import { useReveal } from './hooks/useReveal'

function App() {
  useReveal()

  return (
    <>
      <StarField />
      <Navbar />
      <Hero />
      <About />
      <Launch />
      <MissionControl />
      <Beyond />
      <Contact />
    </>
  )
}

export default App
