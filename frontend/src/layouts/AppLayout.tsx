import Container from "@mui/material/Container";
import Box from "@mui/material/Box";
import { Outlet, useNavigate } from "react-router-dom";
import { Navbar } from "../components/Navbar";
import { clearToken } from "../api/authToken";
import { UserProvider } from "../auth/UserProvider";
import { useUser } from "../auth/useUser";

function AppLayoutContent() {
  const navigate = useNavigate();
  const { clearUser } = useUser();

  const handleLogout = () => {
    clearUser();
    clearToken();
    navigate("/login", { replace: true });
  };

  return (
    <>
      <Navbar onLogout={handleLogout} />
      <Container maxWidth="md">
        <Box sx={{ py: 2, textAlign: "center" }}>
          <Outlet />
        </Box>
      </Container>
    </>
  );
}

export function AppLayout() {
  return (
    <UserProvider>
      <AppLayoutContent />
    </UserProvider>
  );
}