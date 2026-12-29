import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useState } from "react";
import type { AuthUser } from "../../types/auth";
import { AccountFormDialog } from "./AccountFieldDialog";

const navy = "#0f1f3d";
const linkBlue = "#3d8fd1";
const fieldBorder = "#d1d5db";

export type AccountFieldDialogMode = "editFirst" | "editLast" | "editPass";

export type AccountFieldProps = {
  label: string;
  defaultValue?: string;
  disable: boolean;
  mode?: AccountFieldDialogMode;
  type?: "text" | "email" | "password";
  onSaveSuccess?: (user: AuthUser) => void;
  onChangeClick?: () => void;
};

export function AccountField({
  label,
  defaultValue = "",
  type = "text",
  disable,
  mode,
  onSaveSuccess,
  onChangeClick,
}: AccountFieldProps) {
  const [open, setOpen] = useState(false);

  const handleClickOpen = () => {
    if (onChangeClick) {
      onChangeClick();
      return;
    }
    if (mode) {
      setOpen(true);
    }
  };

  const handleClose = () => {
    setOpen(false);
  };

  const displayValue =
    type === "password" ? "••••••••" : (defaultValue ?? "");

  return (
    <Box sx={{ mb: 3 }}>
      <Typography
        component="label"
        sx={(theme) => ({
          display: "block",
          fontWeight: 700,
          color: navy,
          fontSize: "0.95rem",
          mb: 1,
          textAlign: "left",
          ...theme.applyStyles("dark", {
            color: theme.palette.text.primary,
          }),
        })}
      >
        {label}
      </Typography>
      <TextField
        fullWidth
        type={type}
        value={displayValue}
        placeholder=""
        variant="outlined"
        disabled
        slotProps={{
          htmlInput: {
            readOnly: true,
            tabIndex: -1,
            "aria-readonly": true,
          },
          input: {
            readOnly: true,
          },
        }}
        sx={{
          "& .MuiOutlinedInput-root": {
            borderRadius: "6px",
            backgroundColor: "#fff",
            pointerEvents: "none",
            "& fieldset": {
              borderColor: fieldBorder,
            },
          },
          "& .MuiOutlinedInput-root.Mui-disabled": {
            backgroundColor: "#fff",
          },
          "& .MuiOutlinedInput-input": {
            py: 1.75,
            px: 2,
            color: navy,
            cursor: "default",
          },
          "& .MuiOutlinedInput-input.Mui-disabled": {
            color: navy,
            WebkitTextFillColor: navy,
          },
          ...(type === "password" && {
            "& .MuiOutlinedInput-input": {
              letterSpacing: "0.2em",
            },
          }),
        }}
      />
      <Box sx={{ display: "flex", justifyContent: "flex-end", mt: 0.75 }}>
        <Button
          type="button"
          disabled={disable && !onChangeClick}
          disableRipple
          onClick={handleClickOpen}
          sx={{
            minWidth: 0,
            p: 0,
            textTransform: "none",
            fontSize: "0.875rem",
            fontWeight: 500,
            color: linkBlue,
            "&:hover": {
              backgroundColor: "transparent",
              textDecoration: "underline",
            },
          }}
        >
          Change
        </Button>
      </Box>

      {mode && open ? (
        <AccountFormDialog
          key={mode}
          onClose={handleClose}
          mode={mode}
          initialValue={defaultValue}
          onSaveSuccess={(user) => onSaveSuccess?.(user)}
        />
      ) : null}
    </Box>
  );
}