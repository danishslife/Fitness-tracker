import { useState } from "react";
import { EditWeightUnitDialog } from "../components/account/EditWeightUnitDialog";
import { normalizeWeightUnit } from "../utils/weightLabel";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Typography from "@mui/material/Typography";
import { AccountField } from "../components/account/AccountField";
import { DeleteAccountDialog } from "../components/account/DeleteAccountDialog";
import { useUser } from "../auth/useUser";

const navy = "#0f1f3d";
const linkBlue = "#3d8fd1";
const muted = "#6b7280";

const AccountPage = () => {
  const { user, setUser } = useUser();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [weightUnitDialogOpen, setWeightUnitDialogOpen] = useState(false);
  const weightUnit = normalizeWeightUnit(user?.weightUnit);

  const openDeleteDialog = () => setDeleteDialogOpen(true);

  return (
    <Box
      sx={{
        textAlign: "left",
        py: { xs: 2, sm: 4 },
        px: { xs: 0, sm: 1 },
      }}
    >
      <Card
        elevation={0}
        sx={{
          maxWidth: 720,
          mx: "auto",
          p: { xs: 3, sm: 4 },
          borderRadius: "8px",
          boxShadow: "0 4px 24px rgba(15, 31, 61, 0.08)",
          border: "1px solid #eef0f3",
        }}
      >
        <Typography
          variant="h4"
          component="h1"
          sx={(theme) => ({
            fontWeight: 700,
            color: navy,
            fontSize: { xs: "1.75rem", sm: "2rem" },
            mb: 0.5,
            ...theme.applyStyles("dark", {
              color: theme.palette.text.primary,
            }),
          })}
        >
          Account Settings
        </Typography>
        <Typography
          sx={(theme) => ({
            color: muted,
            fontSize: "0.95rem",
            mb: 4,
            ...theme.applyStyles("dark", {
              color: theme.palette.text.secondary,
            }),
          })}
        >
          Edit your name, email etc.
        </Typography>

        <AccountField
          label="First Name"
          defaultValue={user?.firstName ?? ""}
          disable={false}
          mode="editFirst"
          onSaveSuccess={setUser}
        />
        <AccountField
          label="Last Name"
          defaultValue={user?.lastName ?? ""}
          disable={false}
          mode="editLast"
          onSaveSuccess={setUser}
        />
        <AccountField
          label="Email Address"
          type="email"
          defaultValue={user?.email}
          disable={true}
        />
        <AccountField
          label="Password"
          type="password"
          disable={false}
          mode="editPass"
          onSaveSuccess={setUser}
        />
        <AccountField
          label="Weight unit"
          defaultValue={weightUnit === "kg" ? "Kilograms (kg)" : "Pounds (lb)"}
          disable={false}
          onChangeClick={() => setWeightUnitDialogOpen(true)}
        />

        <Box sx={{ mt: 1, mb: 4 }}>
          <Button
            type="button"
            onClick={openDeleteDialog}
            disableRipple
            sx={{
              minWidth: 0,
              p: 0,
              textTransform: "none",
              fontSize: "0.875rem",
              fontWeight: 500,
              color: linkBlue,
              justifyContent: "flex-start",
              "&:hover": {
                backgroundColor: "transparent",
                textDecoration: "underline",
              },
            }}
          >
            Delete Your Account
          </Button>
          <Typography
            sx={(theme) => ({
              color: muted,
              fontSize: "0.8rem",
              mt: 1.25,
              lineHeight: 1.5,
              ...theme.applyStyles("dark", {
                color: theme.palette.text.secondary,
              }),
            })}
          >
            Please note, that all Exercises you have created will be permanently
            erased.
          </Typography>
        </Box>

        <Box
          sx={{
            display: "flex",
            gap: 2,
            flexDirection: { xs: "column", sm: "row" },
          }}
        >
          <Button
            type="button"
            fullWidth
            onClick={openDeleteDialog}
            sx={{
              py: 1.5,
              borderRadius: "6px",
              textTransform: "none",
              fontSize: "1rem",
              fontWeight: 600,
              color: "#fff",
              backgroundColor: navy,
              boxShadow: "none",
              "&:hover": {
                backgroundColor: "#0a1830",
                boxShadow: "none",
              },
            }}
          >
            Delete
          </Button>
        </Box>
      </Card>

      <EditWeightUnitDialog
        open={weightUnitDialogOpen}
        initialUnit={weightUnit}
        onClose={() => setWeightUnitDialogOpen(false)}
        onSaveSuccess={setUser}
      />

      <DeleteAccountDialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
      />
    </Box>
  );
};

export default AccountPage;