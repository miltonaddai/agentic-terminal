import { Navigate, Route, Routes } from "react-router-dom"
import Shell from "@/components/terminal/Shell"
import Dashboard from "@/pages/Dashboard"
import AgentDetail from "@/pages/AgentDetail"
import CreateAgent from "@/pages/CreateAgent"
import Marketplace from "@/pages/Marketplace"
import LaunchFeed from "@/pages/LaunchFeed"
import Backtest from "@/pages/Backtest"
import Landing from "@/pages/Landing"

export default function App() {
  return (
    <Routes>
      <Route index element={<Landing />} />
      <Route element={<Shell />}>
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="agents/:id" element={<AgentDetail />} />
        <Route path="create" element={<CreateAgent />} />
        <Route path="marketplace" element={<Marketplace />} />
        <Route path="launches" element={<LaunchFeed />} />
        <Route path="backtest" element={<Backtest />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
