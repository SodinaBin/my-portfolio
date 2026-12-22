import Navbar from './components/Navbar'
import Hero from './components/Hero'
import About from './components/About'
import MissionControl from './components/MissionControl'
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
      <MissionControl />
      <Contact />
    </>
  )
}

export default App
