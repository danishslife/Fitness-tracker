import { useState } from "react";
import type { MouseEvent } from "react";
import AppBar from "@mui/material/AppBar";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import Box from "@mui/material/Box";
import Avatar from "@mui/material/Avatar";
import IconButton from "@mui/material/IconButton";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import PersonIcon from "@mui/icons-material/Person";
import MenuIcon from "@mui/icons-material/Menu";
import { Link } from "react-router-dom";
import { useUser } from "../auth/useUser";
import { useColorMode } from "../theme/ThemeModeProvider";
import { Button } from "@mui/material";

function getGreeting(hour: number) {
  if (hour >= 5 && hour < 12) {
    return "Morning,";
  }
  if (hour >= 12 && hour < 17) {
    return "Afternoon,";
  }
  if (hour >= 17 && hour < 21) {
    return "Evening,";
  }
  return "Working late?";
}

type NavbarProps = {
  onLogout: () => void;
};

function getInitials(firstName: string, lastName: string) {
  const first = firstName.trim().charAt(0);
  const last = lastName.trim().charAt(0);
  return `${first}${last}`.toUpperCase();
}

export const Navbar = ({ onLogout }: NavbarProps) => {
  const { mode, toggleColorMode } = useColorMode();
  const { user } = useUser();
  const [menuAnchor, setMenuAnchor] = useState<null | HTMLElement>(null);
  const now = new Date();
  const greeting = getGreeting(now.getHours());
  const formattedDate = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(now);

  const displayName = user
    ? [user.firstName, user.lastName].filter(Boolean).join(" ")
    : "";
  const initials = user
    ? getInitials(user.firstName ?? "", user.lastName ?? "")
    : "";

  const handleOpenMenu = (event: MouseEvent<HTMLElement>) => {
    setMenuAnchor(event.currentTarget);
  };

  const handleCloseMenu = () => {
    setMenuAnchor(null);
  };

  const handleLogout = () => {
    handleCloseMenu();
    onLogout();
  };

  const handleToggleColorMode = () => {
    handleCloseMenu();
    toggleColorMode();
  };

  const toolbarSx = {
    justifyContent: "space-between",
    alignItems: "center",
    py: 1.5,
    minHeight: 72,
  } as const;

  const navLeadingSx = {
    display: "flex",
    alignItems: "center",
    gap: 1.8,
    minWidth: 0,
  } as const;

  const navActionsSx = {
    display: "flex",
    alignItems: "center",
    flexShrink: 0,
    gap: 1,
  } as const;

  return (
    <AppBar position="static" elevation={0}>
      <Toolbar sx={toolbarSx}>
        <Box sx={navLeadingSx}>
          <Avatar
            sx={{
              width: 48,
              height: 48,
              fontSize: "1rem",
              fontWeight: 700,
            }}
          >
            {initials || <PersonIcon fontSize="medium" />}
          </Avatar>
          <Box sx={{ textAlign: "left" }}>
            <Typography variant="body2" sx={{ lineHeight: 1.3 }}>
              {greeting}
            </Typography>
            <Typography
              variant="subtitle1"
              sx={{ fontWeight: 700, lineHeight: 1.3 }}
            >
              {displayName || " "}
            </Typography>
            <Typography
              variant="caption"
              sx={{ opacity: 0.75, display: "block", lineHeight: 1.7 }}
            >
              {formattedDate}
            </Typography>
          </Box>
        </Box>

        <Box sx={navActionsSx} component="nav" aria-label="Main navigation">
          <Button color="inherit" component={Link} to="/">
            Home
          </Button>
          <Button color="inherit" component={Link} to="/templates">
            My Templates
          </Button>
          <Button color="inherit" component={Link} to="/account">
            Account
          </Button>

          <IconButton
            color="inherit"
            aria-label="open menu"
            aria-controls={menuAnchor ? "navbar-menu" : undefined}
            aria-haspopup="true"
            aria-expanded={menuAnchor ? "true" : undefined}
            onClick={handleOpenMenu}
          >
            <MenuIcon />
          </IconButton>
        </Box>

        <Menu
          id="navbar-menu"
          anchorEl={menuAnchor}
          open={Boolean(menuAnchor)}
          onClose={handleCloseMenu}
          anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
          transformOrigin={{ vertical: "top", horizontal: "right" }}
        >
          <MenuItem onClick={handleToggleColorMode}>
            {mode === "dark" ? "Light mode" : "Dark mode"}
          </MenuItem>

          <MenuItem onClick={handleLogout}>Log out</MenuItem>
        </Menu>
      </Toolbar>
    </AppBar>
  );
};