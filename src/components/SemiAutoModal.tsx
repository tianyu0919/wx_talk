import React, { useEffect, useState } from "react";
import { Send, Copy, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

// 获取 electron ipcRenderer
const getIpcRenderer = () => {
  if (typeof window === "undefined") return null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const win = window as any;
  const req = win.electronRequire || win.require;
  if (typeof req === "function") {
    return req("electron").ipcRenderer;
  }
  return null;
};

const ipcRenderer = getIpcRenderer();

interface ReplyRequest {
  sender: string;
  reply: string;
  strategy: "clipboard" | "idle_send" | "force_send";
}

export const SemiAutoModal = () => {
  const [request, setRequest] = useState<ReplyRequest | null>(null);
  const [editedReply, setEditedReply] = useState("");

  useEffect(() => {
    if (!ipcRenderer) return;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const handleReply = (_: any, data: ReplyRequest) => {
      setRequest(data);
      setEditedReply(data.reply);
    };

    ipcRenderer.on("semi-auto-reply", handleReply);

    return () => {
      ipcRenderer.removeListener("semi-auto-reply", handleReply);
    };
  }, []);

  if (!request) return null;

  const handleSend = (overrideStrategy?: "idle_send" | "clipboard") => {
    if (ipcRenderer) {
      ipcRenderer.invoke("send-manual-reply", {
        sender: request.sender,
        replyText: editedReply,
        strategy: overrideStrategy || request.strategy,
      });
    }
    setRequest(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-background brutalist-border brutalist-shadow w-full max-w-lg p-6 relative">
        <button
          onClick={() => setRequest(null)}
          className="absolute right-4 top-4 text-foreground/50 hover:text-foreground"
        >
          <X size={24} />
        </button>

        <h3 className="text-2xl font-black uppercase tracking-widest mb-2 border-b-4 border-border pb-2 inline-block">
          半自动确认
        </h3>
        <p className="text-sm font-bold mt-2 mb-6 uppercase text-muted-foreground">
          来自联系人 <span className="text-foreground bg-accent px-1">{request.sender}</span> 的新消息，AI 已生成候选回复。
        </p>

        <Textarea
          value={editedReply}
          onChange={(e) => setEditedReply(e.target.value)}
          className="min-h-[160px] text-lg font-bold brutalist-border brutalist-shadow-sm rounded-none resize-none mb-6 focus-visible:ring-0"
        />

        <div className="flex justify-end gap-4">
          <Button
            variant="outline"
            onClick={() => handleSend("clipboard")}
            className="brutalist-border rounded-none h-12 font-bold uppercase tracking-wider gap-2 shadow-none hover:bg-secondary"
          >
            <Copy size={18} />
            仅复制
          </Button>
          <Button
            onClick={() => handleSend()}
            className="brutalist-border brutalist-shadow bg-primary text-primary-foreground rounded-none h-12 font-bold uppercase tracking-wider gap-2 transition-none hover:bg-primary/90"
          >
            <Send size={18} />
            {request.strategy === "clipboard" ? "确认 (复制)" : "确认发送"}
          </Button>
        </div>
      </div>
    </div>
  );
};
