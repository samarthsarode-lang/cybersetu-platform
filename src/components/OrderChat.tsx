"use client";

import React, { useState, useEffect, useRef } from "react";
import { Send, Paperclip, FileText, CheckCircle2, User, Shield } from "lucide-react";
import { formatDate } from "@/lib/utils";

interface ChatMessage {
  id: string;
  senderId: string;
  sender: { id: string; fullName: string | null; role: string };
  message: string;
  hasAttachment: boolean;
  attachmentKey: string | null;
  createdAt: string;
}

interface OrderChatProps {
  orderId: string;
  currentUserId: string;
}

export function OrderChat({ orderId, currentUserId }: OrderChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState("");
  const [sending, setSending] = useState(false);
  const [uploadingAttachment, setUploadingAttachment] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const fetchMessages = async () => {
    try {
      const res = await fetch(`/api/orders/${orderId}/chat`);
      const data = await res.json();
      if (data.messages) {
        setMessages(data.messages);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchMessages();
    const interval = setInterval(fetchMessages, 3000);
    return () => clearInterval(interval);
  }, [orderId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = async (attachmentPayload?: any) => {
    if (!inputText.trim() && !attachmentPayload) return;

    setSending(true);
    try {
      const res = await fetch(`/api/orders/${orderId}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: inputText.trim(),
          attachment: attachmentPayload,
        }),
      });

      if (res.ok) {
        setInputText("");
        fetchMessages();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSending(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingAttachment(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("category", "CHAT_ATTACHMENT");

      const res = await fetch("/api/documents/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");

      // Send chat message with the uploaded document metadata
      await handleSendMessage(data.document);
    } catch (err: any) {
      alert(err.message || "Failed to upload file");
    } finally {
      setUploadingAttachment(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-sm flex flex-col h-[520px] overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
          <span className="font-bold text-slate-800 text-sm">Direct Operator Help & Chat</span>
        </div>
        <span className="text-[11px] text-slate-500">
          Auto-purged with order completion
        </span>
      </div>

      {/* Message Stream */}
      <div className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-4">
        {messages.length === 0 ? (
          <div className="h-full flex items-center justify-center text-xs text-slate-400">
            No messages yet. Ask any question or send updated documents here.
          </div>
        ) : (
          messages.map((msg) => {
            const isMe = msg.senderId === currentUserId;
            const isStaff = msg.sender.role === "OPERATOR" || msg.sender.role === "ADMIN";

            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}
              >
                <div className="flex items-center gap-1.5 mb-1 text-[10px] text-slate-400">
                  <span className="font-semibold text-slate-700">
                    {msg.sender.fullName || "User"}
                  </span>
                  <span
                    className={`px-1.5 py-0.2 rounded text-[9px] font-bold uppercase ${
                      isStaff ? "bg-purple-100 text-purple-700" : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {msg.sender.role}
                  </span>
                  <span>•</span>
                  <span>{formatDate(msg.createdAt)}</span>
                </div>

                <div
                  className={`p-3.5 rounded-2xl max-w-sm sm:max-w-md text-xs leading-relaxed ${
                    isMe
                      ? "bg-blue-600 text-white rounded-tr-none shadow-md shadow-blue-500/10"
                      : "bg-slate-100 text-slate-800 rounded-tl-none border border-slate-200/80"
                  }`}
                >
                  <p className="whitespace-pre-wrap">{msg.message}</p>

                  {msg.hasAttachment && (
                    <div
                      className={`mt-2 p-2 rounded-xl flex items-center gap-2 text-[11px] font-medium ${
                        isMe ? "bg-blue-700/60 text-white" : "bg-white text-slate-700 border"
                      }`}
                    >
                      <FileText className="w-4 h-4 shrink-0" />
                      <span className="truncate">Correction Attachment Provided</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Form */}
      <div className="p-3 bg-slate-50 border-t border-slate-200 shrink-0">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="flex items-center gap-2"
        >
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            className="hidden"
            accept=".pdf,.jpg,.jpeg,.png"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploadingAttachment}
            className="p-2.5 text-slate-500 hover:text-slate-800 hover:bg-slate-200 rounded-xl transition-colors"
            title="Attach Document / Correction"
          >
            <Paperclip className="w-5 h-5" />
          </button>

          <input
            type="text"
            placeholder={
              uploadingAttachment
                ? "Encrypting and uploading attachment..."
                : "Type message or reply to operator..."
            }
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            disabled={uploadingAttachment || sending}
            className="flex-1 px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
          />

          <button
            type="submit"
            disabled={(!inputText.trim() && !uploadingAttachment) || sending}
            className="p-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white rounded-xl shadow-md transition-all"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
