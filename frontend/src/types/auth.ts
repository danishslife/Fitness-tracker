export type WeightUnit = "lb" | "kg";

export type AuthUser = {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  weightUnit: WeightUnit;
};

export type AuthResponse = {
  token: string;
  user: AuthUser;
};
