import { API_PATHS } from "@/src/utils/api/apiPaths"
import api from "@/src/utils/api/axiosInstance"

export const getAllNotifications= async()=>{
    const {data} = await api.get(API_PATHS.NOTIFICATIONS.GET_ALL)
    return data
}


export const sendNotification= async(notificationData)=>{
    const {data} = await api.post(API_PATHS.NOTIFICATIONS.SEND, notificationData)
    return data
}