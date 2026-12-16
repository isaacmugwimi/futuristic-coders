"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  loginUser,
  logoutUser,
  forgotPassword,
  resetPassword,
} from "@/src/services/auth/auth.service";

// ============================================================================
// LOGIN
// ============================================================================

export const useLogin = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: loginUser,

    onSuccess: () => {
      queryClient.clear();
    },
  });
};

// ============================================================================
// LOGOUT
// ============================================================================

export const useLogout = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: logoutUser,

    onSuccess: () => {
      queryClient.clear();
    },
  });
};

// ============================================================================
// FORGOT PASSWORD
// ============================================================================

export const useForgotPassword = () => {
  return useMutation({
    mutationFn: forgotPassword,
  });
};

// ============================================================================
// RESET PASSWORD
// ============================================================================

export const useResetPassword = () => {
  return useMutation({
    mutationFn: resetPassword,
  });
};
