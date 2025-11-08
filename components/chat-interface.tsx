"use client"

import { useState, useEffect, useRef } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Send, Wifi, WifiOff, Image as ImageIcon, Paperclip, X } from "lucide-react"
import { ScrollArea } from "@/components/ui/scroll-area"
import { sendMessage } from "@/lib/actions/messages"
import { useRouter } from "next/navigation"
import { useRealtimeMessages } from "@/hooks/use-realtime-messages"
import { Badge } from "@/components/ui/badge"
import { useNotifications } from "@/hooks/use-notifications"

interface Message {
  id: string
  sender_id: string
  recipient_id: string
  content: string
  created_at: string
  attachment_url?: string | null
  attachment_type?: string | null
  sender: {
    id: string
    full_name: string | null
  }
}

interface ChatInterfaceProps {
  currentUserId: string
  partnerId: string
  partnerName: string
  partnerAvatar: string | null
  initialMessages: Message[]
  userType: "trainer" | "student"
}

/**
 * A chat interface component for messaging between users.
 *
 * This component provides a complete chat interface, including a message display area,
 * an input field for sending messages, and user information for the chat partner. It
 * handles sending messages and refreshing the chat view.
 *
 * @param {object} props - The props for the component.
 * @param {string} props.currentUserId - The ID of the current user.
 * @param {string} props.partnerId - The ID of the chat partner.
 * @param {string} props.partnerName - The name of the chat partner.
 * @param {string | null} props.partnerAvatar - The avatar URL of the chat partner.
 * @param {Message[]} props.initialMessages - An array of initial messages to display.
 * @param {"trainer" | "student"} props.userType - The type of the current user.
 * @returns {JSX.Element} The chat interface component.
 */
export function ChatInterface({
  currentUserId,
  partnerId,
  partnerName,
  partnerAvatar,
  initialMessages,
  userType,
}: ChatInterfaceProps) {
  const [messageInput, setMessageInput] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [selectedImage, setSelectedImage] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const router = useRouter()
  const scrollAreaRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const { notifyNewMessage } = useNotifications()

  // Use realtime messages hook
  const { messages, isConnected } = useRealtimeMessages({
    currentUserId,
    partnerId,
    initialMessages,
    onNewMessage: (message) => {
      // Send notification for new messages from partner
      if (message.sender_id === partnerId) {
        notifyNewMessage(partnerName, message.content)
      }
      // Auto-scroll to bottom
      setTimeout(scrollToBottom, 100)
    },
  })

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const scrollToBottom = () => {
    if (scrollAreaRef.current) {
      const scrollContainer = scrollAreaRef.current.querySelector("[data-radix-scroll-area-viewport]")
      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight
      }
    }
  }

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file && file.type.startsWith("image/")) {
      setSelectedImage(file)
      const reader = new FileReader()
      reader.onloadend = () => {
        setImagePreview(reader.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  const handleRemoveImage = () => {
    setSelectedImage(null)
    setImagePreview(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
  }

  const handleSendMessage = async () => {
    if ((messageInput.trim() || selectedImage) && !isLoading) {
      setIsLoading(true)
      const messageTxt = messageInput
      const imageFile = selectedImage
      setMessageInput("") // Clear input immediately for better UX
      setSelectedImage(null)
      setImagePreview(null)
      
      try {
        let attachmentUrl: string | undefined
        let attachmentType: string | undefined

        // Upload image first if selected
        if (imageFile) {
          const formData = new FormData()
          formData.append("file", imageFile)
          
          // Upload to server (we'll need to create an API route)
          const response = await fetch("/api/upload-message-attachment", {
            method: "POST",
            body: formData,
          })
          
          if (response.ok) {
            const data = await response.json()
            attachmentUrl = data.url
            attachmentType = imageFile.type
          }
        }

        await sendMessage(partnerId, messageTxt || "📎 Imagem", attachmentUrl, attachmentType)
        // Message will be added via realtime subscription
        setTimeout(scrollToBottom, 100)
      } catch (error) {
        console.error("Error sending message:", error)
        // Restore message on error
        setMessageInput(messageTxt)
        if (imageFile) {
          setSelectedImage(imageFile)
        }
      } finally {
        setIsLoading(false)
        if (fileInputRef.current) {
          fileInputRef.current.value = ""
        }
      }
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-black text-balance">Mensagens</h2>
        <p className="text-muted-foreground">
          {userType === "student" ? "Converse com seu personal trainer" : "Converse com seu aluno"}
        </p>
      </div>

      <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
        <CardHeader className="border-b border-border/50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Avatar className="h-10 w-10 border-2 border-primary/20">
                <AvatarImage src={partnerAvatar || "/placeholder.svg"} />
                <AvatarFallback className="bg-primary/10 text-primary font-bold">{partnerName.charAt(0)}</AvatarFallback>
              </Avatar>
              <div>
                <CardTitle className="text-lg">{partnerName}</CardTitle>
                <CardDescription className="text-xs">
                  {userType === "student" ? "Personal Trainer" : "Aluno"}
                </CardDescription>
              </div>
            </div>
            <Badge variant={isConnected ? "default" : "secondary"} className="gap-1.5">
              {isConnected ? (
                <>
                  <Wifi className="h-3 w-3" />
                  <span>Online</span>
                </>
              ) : (
                <>
                  <WifiOff className="h-3 w-3" />
                  <span>Conectando...</span>
                </>
              )}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <ScrollArea ref={scrollAreaRef} className="h-[calc(100vh-24rem)] p-4">
            <div className="space-y-4">
              {messages.length > 0 ? (
                messages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex ${message.sender_id === currentUserId ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[70%] rounded-lg overflow-hidden ${
                        message.sender_id === currentUserId
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-foreground"
                      }`}
                    >
                      {message.attachment_url && message.attachment_type?.startsWith("image/") ? (
                        <div className="mb-2">
                          <img
                            src={message.attachment_url}
                            alt="Attachment"
                            className="w-full max-w-sm rounded-lg cursor-pointer hover:opacity-90 transition-opacity"
                            onClick={() => window.open(message.attachment_url!, "_blank")}
                          />
                        </div>
                      ) : null}
                      <div className="p-3">
                        <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                        <p
                          className={`text-xs mt-1 ${
                            message.sender_id === currentUserId ? "text-primary-foreground/70" : "text-muted-foreground"
                          }`}
                        >
                          {new Date(message.created_at).toLocaleTimeString("pt-BR", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <p>Nenhuma mensagem ainda. Comece a conversa!</p>
                </div>
              )}
            </div>
          </ScrollArea>
          <div className="border-t border-border/50 p-4">
            {imagePreview && (
              <div className="mb-3 relative inline-block">
                <img src={imagePreview} alt="Preview" className="max-h-32 rounded-lg border-2 border-primary/20" />
                <Button
                  size="icon"
                  variant="destructive"
                  className="absolute -top-2 -right-2 h-6 w-6 rounded-full"
                  onClick={handleRemoveImage}
                >
                  <X className="h-3 w-3" />
                </Button>
              </div>
            )}
            <div className="flex gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageSelect}
                className="hidden"
                disabled={isLoading}
              />
              <Button
                type="button"
                size="icon"
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
                disabled={isLoading}
                className="shrink-0"
              >
                <ImageIcon className="h-4 w-4" />
              </Button>
              <Input
                placeholder="Digite sua mensagem..."
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleSendMessage()}
                disabled={isLoading}
              />
              <Button
                onClick={handleSendMessage}
                disabled={isLoading || (!messageInput.trim() && !selectedImage)}
                className="bg-primary hover:bg-primary/90 shrink-0"
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
