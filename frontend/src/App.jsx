import { BrowserRouter, Routes, Route } from "react-router-dom";
import Home from "./components/Home.jsx";
import "./App.css";
import Register from "./components/Register.jsx";
import Login from "./components/Login.jsx";
import PassengerDashboard from "./components/PassengerDashboard";
import DriverDashboard from "./components/DriverDashboard";
import DriverVerification from "./components/DriverVerification.jsx";
import OrganizationDashboard from "./components/OrganizationDashboard.jsx";



function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/register/" element={<Register />} />
        <Route path="/login/" element={<Login />} />
        <Route path="/passenger-dashboard/" element={<PassengerDashboard />} />
        <Route path="/driver-dashboard/" element={<DriverDashboard />} />
        <Route path="/driver-verification/"element={<DriverVerification />}/>
        <Route path="/organization-dashboard/"element={<OrganizationDashboard />}/>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
