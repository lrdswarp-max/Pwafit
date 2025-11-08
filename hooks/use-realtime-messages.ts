"use client"

import { useEffect, useState, useCallback } from "react"
import { createClient } from "@/lib/supabase/client"
import { RealtimeChannel } from "@supabase/supabase-js"

interface Message {
  id: string
  sender_id: string
  recipient_id: string
  content: string
  created_at: string
  read_at: string | null
  attachment_url?: string | null
  attachment_type?: string | null
  sender?: {
    id: string
    full_name: string | null
  }
}

interface UseRealtimeMessagesOptions {
  currentUserId: string
  partnerId: string
  initialMessages?: Message[]
  onNewMessage?: (message: Message) => void
}

/**
 * Custom hook for real-time chat functionality with Supabase.
 * 
 * This hook subscribes to Supabase Realtime for new messages between the current user
 * and a chat partner. It automatically updates the messages list when new messages arrive.
 * 
 * @param options - Configuration options for the hook
 * @returns Messages array and channel status
 */
export function useRealtimeMessages({
  currentUserId,
  partnerId,
  initialMessages = [],
  onNewMessage,
}: UseRealtimeMessagesOptions) {
  const [messages, setMessages] = useState<Message[]>(initialMessages)
  const [channel, setChannel] = useState<RealtimeChannel | null>(null)
  const [isConnected, setIsConnected] = useState(false)
  const supabase = createClient()

  // Update messages when initialMessages changes
  useEffect(() => {
    setMessages(initialMessages)
  }, [initialMessages])

  // Subscribe to realtime updates
  useEffect(() => {
    const messagesChannel = supabase
      .channel(`chat:${currentUserId}:${partnerId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `or(and(sender_id.eq.${currentUserId},recipient_id.eq.${partnerId}),and(sender_id.eq.${partnerId},recipient_id.eq.${currentUserId}))`,
        },
        async (payload) => {
          const newMessage = payload.new as Message

          // Fetch sender information
          const { data: senderData } = await supabase
            .from("users")
            .select("id, full_name")
            .eq("id", newMessage.sender_id)
            .single()

          const messageWithSender = {
            ...newMessage,
            sender: senderData,
          }

          setMessages((prev) => {
            // Check if message already exists (prevent duplicates)
            const exists = prev.some((msg) => msg.id === newMessage.id)
            if (exists) return prev
            return [...prev, messageWithSender]
          })

          // Call callback if provided
          if (onNewMessage && newMessage.sender_id !== currentUserId) {
            onNewMessage(messageWithSender)
          }
        },
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "messages",
          filter: `or(and(sender_id.eq.${currentUserId},recipient_id.eq.${partnerId}),and(sender_id.eq.${partnerId},recipient_id.eq.${currentUserId}))`,
        },
        (payload) => {
          const updatedMessage = payload.new as Message
          setMessages((prev) =>
            prev.map((msg) => (msg.id === updatedMessage.id ? { ...msg, ...updatedMessage } : msg)),
          )
        },
      )
      .subscribe((status) => {
        setIsConnected(status === "SUBSCRIBED")
      })

    setChannel(messagesChannel)

    // Cleanup
    return () => {
      messagesChannel.unsubscribe()
    }
  }, [currentUserId, partnerId, supabase, onNewMessage])

  const addOptimisticMessage = useCallback((message: Message) => {
    setMessages((prev) => [...prev, message])
  }, [])

  const removeOptimisticMessage = useCallback((tempId: string) => {
    setMessages((prev) => prev.filter((msg) => msg.id !== tempId))
  }, [])

  return {
    messages,
    isConnected,
    channel,
    addOptimisticMessage,
    removeOptimisticMessage,
  }
}
