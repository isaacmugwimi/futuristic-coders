"use client"
import { getAllNotifications } from "@/src/services/notifications/notification.service"
import { useQuery } from "@tanstack/react-query"

const STALE_TIME = 1000 *60 *5
// Get all notifications

export const useNotifications= ()=>
    useQuery({
        queryKey:["notifications"],
        queryFn: getAllNotifications,
        staleTime:STALE_TIME
    })