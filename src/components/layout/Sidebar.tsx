import React from "react";
import { Bot, Shield, Settings, MessageSquare } from "lucide-react";
import { TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Sidebar = () => {
  return (
    <aside className="w-64 bg-background border-r-4 border-border flex flex-col p-6 shrink-0 relative z-20 brutalist-shadow h-full overflow-y-auto">
      <div className="flex items-center gap-3 mb-12 mt-2 p-3 bg-accent brutalist-border brutalist-shadow">
        <div className="flex items-center justify-center w-10 h-10 bg-primary text-primary-foreground brutalist-border">
          <Bot size={24} />
        </div>
        <div>
          <h1 className="text-xl font-bold tracking-tighter text-foreground uppercase">
            微信智代
          </h1>
          <p className="text-[10px] text-foreground font-bold tracking-widest uppercase">
            AI Agent v1.0
          </p>
        </div>
      </div>

      <TabsList className="flex flex-col h-auto space-y-4 items-stretch bg-transparent p-0">
        <TabsTrigger
          value="settings"
          className="flex items-center justify-start gap-3 px-4 py-4 w-full brutalist-border font-bold uppercase tracking-wide text-sm data-[active]:bg-primary data-[active]:text-primary-foreground data-[active]:brutalist-shadow text-foreground bg-background rounded-none"
        >
          <Settings size={18} />
          全局设置
        </TabsTrigger>
        <TabsTrigger
          value="contacts"
          className="flex items-center justify-start gap-3 px-4 py-4 w-full brutalist-border font-bold uppercase tracking-wide text-sm data-[active]:bg-primary data-[active]:text-primary-foreground data-[active]:brutalist-shadow text-foreground bg-background rounded-none"
        >
          <MessageSquare size={18} />
          联系人策略
        </TabsTrigger>
      </TabsList>

      <div className="mt-auto pt-6 border-t-4 border-border text-xs text-foreground font-bold uppercase tracking-widest flex items-center gap-2 justify-center bg-accent py-3 brutalist-border brutalist-shadow">
        <Shield size={16} className="text-foreground" />
        本地加密运行
      </div>
    </aside>
  );
};
