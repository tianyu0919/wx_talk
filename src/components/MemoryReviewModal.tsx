import { useEffect, useState } from 'react';
import { Check, X, ShieldAlert } from 'lucide-react';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export const MemoryReviewModal = () => {
  const [pendingMemories, setPendingMemories] = useState<any[]>([]);

  const fetchPendingMemories = async () => {
    if ((window as any).ipcRenderer) {
      const memories = await (window as any).ipcRenderer.invoke('get-pending-memories');
      setPendingMemories(memories || []);
    }
  };

  useEffect(() => {
    fetchPendingMemories();
    const interval = setInterval(fetchPendingMemories, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleApprove = async (id: number) => {
    if ((window as any).ipcRenderer) {
      await (window as any).ipcRenderer.invoke('approve-memory', id);
      setPendingMemories(prev => prev.filter(m => m.id !== id));
    }
  };

  const handleReject = async (id: number) => {
    if ((window as any).ipcRenderer) {
      await (window as any).ipcRenderer.invoke('reject-memory', id);
      setPendingMemories(prev => prev.filter(m => m.id !== id));
    }
  };

  if (pendingMemories.length === 0) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-4 max-w-sm w-full">
      {pendingMemories.map(memory => (
        <Card key={memory.id} className="bg-background border-2 border-primary brutalist-shadow-sm animate-in slide-in-from-bottom-5">
          <CardHeader className="p-4 pb-2 border-b-2 border-border bg-accent/20">
            <CardTitle className="text-sm font-black flex items-center gap-2 uppercase tracking-wider">
              <ShieldAlert size={16} className="text-destructive" />
              记忆写入守卫 (Write Guard)
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 text-sm font-medium space-y-2">
            <p className="text-muted-foreground text-xs uppercase font-bold tracking-wider">
              联系人: <span className="text-foreground">{memory.contact_id}</span>
            </p>
            <p className="leading-relaxed bg-muted p-2 rounded-sm brutalist-border">{memory.summary}</p>
            <div className="flex gap-2 text-xs">
              <span className="bg-primary/10 text-primary px-2 py-0.5 rounded-sm font-bold">重要性: {memory.importance}</span>
              <span className="bg-secondary text-secondary-foreground px-2 py-0.5 rounded-sm font-bold">{memory.emotional_tone}</span>
            </div>
          </CardContent>
          <CardFooter className="p-4 pt-2 gap-2">
            <Button 
              variant="default" 
              className="flex-1 brutalist-border rounded-none font-bold tracking-wider"
              onClick={() => handleApprove(memory.id)}
            >
              <Check size={16} className="mr-1" /> 批准写入
            </Button>
            <Button 
              variant="destructive" 
              className="flex-1 brutalist-border rounded-none font-bold tracking-wider"
              onClick={() => handleReject(memory.id)}
            >
              <X size={16} className="mr-1" /> 拒绝并丢弃
            </Button>
          </CardFooter>
        </Card>
      ))}
    </div>
  );
};
