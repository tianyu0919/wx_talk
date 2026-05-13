import { Tabs, TabsContent } from "@/components/ui/tabs";

import { useConfig } from "./hooks/useConfig";
import { Sidebar } from "./components/layout/Sidebar";
import { GlobalSettings } from "./components/settings/GlobalSettings";
import { ContactStrategy } from "./components/settings/ContactStrategy";
import { SemiAutoModal } from "./components/SemiAutoModal";
import { MemoryReviewModal } from "./components/MemoryReviewModal";

export default function App() {
  const { config, updateConfig, loading } = useConfig();

  if (loading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background text-muted-foreground">
        <span className="w-2 h-2 rounded-full bg-primary animate-pulse mr-2" />
        正在加载配置...
      </div>
    );
  }

  return (
    <Tabs orientation="vertical" defaultValue="settings" className="flex h-screen w-full bg-background text-foreground font-sans overflow-hidden">
      {/* Left Sidebar Navigation */}
      <Sidebar />

      {/* Right Main Content Area */}
      <main className="flex-1 overflow-y-auto bg-background scroll-smooth border-l-4 border-border relative h-full">
        <div className="p-8 lg:p-12 max-w-5xl mx-auto w-full min-h-full">
          <div className="flex justify-end mb-8 relative z-20">
            <div className="inline-flex items-center gap-3 text-sm font-black uppercase tracking-widest text-foreground bg-accent px-4 py-2 brutalist-border brutalist-shadow">
              <span className="w-2.5 h-2.5 bg-foreground animate-pulse brutalist-border" />
              系统运行中
            </div>
          </div>

          {/* Settings Content */}
          <TabsContent value="settings" className="m-0 border-none p-0 outline-none">
            <GlobalSettings config={config} updateConfig={updateConfig} />
          </TabsContent>

          {/* Contacts Content */}
          <TabsContent value="contacts" className="m-0 border-none p-0 outline-none">
            <ContactStrategy config={config} updateConfig={updateConfig} />
          </TabsContent>
        </div>
      </main>

      {/* 半自动模式消息弹窗 */}
      <SemiAutoModal />

      {/* 记忆审查面板 */}
      <MemoryReviewModal />
    </Tabs>
  );
}
