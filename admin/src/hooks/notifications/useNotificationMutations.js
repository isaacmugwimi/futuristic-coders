"use client";

import { sendNotification } from "@/src/services/notifications/notification.service";
import { useMutation, useQueryClient } from "@tanstack/react-query";

// Send notification

export const useSendNotification = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: sendNotification,
    onError: (error) => {
      console.error("SEND FAILED:", error.message, error);
    },
    onSettled: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["notifications"],
      });
    },
  });
};
