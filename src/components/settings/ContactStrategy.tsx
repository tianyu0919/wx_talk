import React, { useRef, useState, useCallback } from "react";
import type { GlobalConfig } from "@/types";
import { UserCheck, Sparkles, Zap, Trash2, UploadCloud, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";

import { Input } from "@/components/ui/input";

interface ContactStrategyProps {
  config: GlobalConfig;
  updateConfig: (config: GlobalConfig) => void;
}

export const ContactStrategy = ({ config, updateConfig }: ContactStrategyProps) => {
  const [analyzingIdx, setAnalyzingIdx] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, idx: number) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setAnalyzingIdx(idx);
    try {
      const text = await file.text();
      // 调用 IPC 进行大模型分析
      const windowObj = window as any;
      if (!windowObj.require) {
        alert('需要在 Electron 环境下运行此功能');
        return;
      }
      const response = await windowObj.require('electron').ipcRenderer.invoke('analyze-chat-history', {
        fileContent: text,
        contactName: config.contacts[idx].id,
        config: config
      });

      if (response.success) {
        const { relationshipState, toneBoundary } = response.data;
        updateContact(idx, {
          relationship: {
            ...config.contacts[idx].relationship!,
            relationship_state: relationshipState,
            tone_boundary: toneBoundary
          }
        });
        alert('✅ 智能分析完成，已自动填充关系状态与边界控制！');
      } else {
        alert('❌ 分析失败: ' + response.error);
      }
    } catch (error: any) {
      alert('❌ 分析过程中发生错误: ' + error.message);
    } finally {
      setAnalyzingIdx(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const updateContact = useCallback((idx: number, updates: Partial<typeof config.contacts[0]>) => {
    const newContacts = [...config.contacts];
    newContacts[idx] = { ...newContacts[idx], ...updates };
    updateConfig({ ...config, contacts: newContacts });
  }, [config, updateConfig]);

  const removeContact = useCallback((idx: number) => {
    if (window.confirm(`确定要删除联系人 "${config.contacts[idx].id}" 的策略吗？此操作不可恢复。`)) {
      const newContacts = config.contacts.filter((_, i) => i !== idx);
      updateConfig({ ...config, contacts: newContacts });
    }
  }, [config, updateConfig]);

  const addContact = useCallback(() => {
    const newContact = {
      id: `新联系人_${Date.now().toString().slice(-4)}`,
      enabled: true,
      mode: "semi-auto" as const,
      prompt: "你是一个得力的助手，请根据对方的话给出专业的回复。",
      sendStrategy: "global" as const,
      profile: { facts: [], preferences: [], sensitive_topics: [] },
      relationship: { relationship_state: "", tone_boundary: "", recent_context: "" }
    };
    updateConfig({ ...config, contacts: [...config.contacts, newContact] });
  }, [config, updateConfig]);
  return (
    <div className="space-y-12 mt-0">
      <div className="flex items-end justify-between mb-12 border-b-4 border-border pb-6">
        <div>
          <h2 className="text-5xl font-black tracking-tighter text-foreground mb-4 uppercase">
            人格矩阵.
          </h2>
          <p className="text-foreground font-bold tracking-wide max-w-xl bg-accent p-2 brutalist-border brutalist-shadow-sm inline-block">
            为不同的对话对象注入专属的灵魂与处理逻辑。
          </p>
        </div>
        <Button 
          onClick={addContact}
          className="gap-2 brutalist-shadow bg-primary text-primary-foreground brutalist-border rounded-none h-14 px-6 font-bold uppercase tracking-widest transition-none"
        >
          <UserCheck size={20} />
          添加规则
        </Button>
      </div>

      <div className="grid gap-8">
        {/* 隐藏的文件上传 Input */}
        <input 
          type="file" 
          accept=".txt,.json,.csv"
          ref={fileInputRef} 
          className="hidden" 
          onChange={(e) => {
            const idxStr = e.target.getAttribute('data-idx');
            if (idxStr !== null) {
              handleFileUpload(e, parseInt(idxStr, 10));
            }
          }}
        />

        {config.contacts.map((contact, idx) => (
          <Card
            key={idx}
            className="bg-card brutalist-border brutalist-shadow rounded-none"
          >
            <CardHeader className="flex flex-row items-center justify-between pb-4 border-b-4 border-border bg-muted p-6">
              <div className="flex items-center gap-6">
                <div className="w-16 h-16 bg-accent brutalist-border flex items-center justify-center font-black text-3xl text-foreground brutalist-shadow-sm">
                  {contact.id.charAt(0)}
                </div>
                <div>
                  <Input 
                    value={contact.id} 
                    onChange={(e) => updateContact(idx, { id: e.target.value })}
                    className="text-3xl font-black text-foreground uppercase bg-transparent border-none shadow-none h-auto p-0 focus-visible:ring-0 w-[300px]"
                  />
                  <div className="flex gap-3 mt-3">
                    <Badge
                      variant={contact.enabled ? "default" : "secondary"}
                      className="rounded-none brutalist-border font-bold uppercase tracking-wider px-3 py-1 shadow-none"
                    >
                      {contact.enabled ? "规则激活" : "规则冻结"}
                    </Badge>
                    <Badge
                      variant="outline"
                      className="rounded-none border-2 border-border font-bold uppercase tracking-wider px-3 py-1 bg-background text-foreground shadow-none"
                    >
                      {contact.mode === "auto"
                        ? "全自动执行"
                        : "半自动确认"}
                    </Badge>
                  </div>
                </div>
              </div>
                <div className="flex items-center gap-4">
                  <Switch 
                    checked={contact.enabled} 
                    onCheckedChange={(val) => updateContact(idx, { enabled: val })}
                    className="scale-125" 
                  />
                  <Button 
                    variant="destructive" 
                    size="icon" 
                    className="brutalist-border rounded-none shadow-none"
                    onClick={() => removeContact(idx)}
                  >
                    <Trash2 size={16} />
                  </Button>
                </div>
            </CardHeader>
            <CardContent className="p-8 space-y-8">
              <div className="grid md:grid-cols-2 gap-8">
                <div className="space-y-4">
                  <Label className="flex items-center gap-2 font-bold text-lg uppercase tracking-wide">
                    <Sparkles size={18} className="text-primary" />
                    介入模式
                  </Label>
                  <Select 
                      value={contact.mode} 
                      onValueChange={(val) =>
                        updateContact(idx, { ...contact, mode: val as "auto" | "semi-auto" })
                      }
                    >
                    <SelectTrigger className="bg-background brutalist-border brutalist-shadow-sm w-full text-left rounded-none h-12 font-bold focus:ring-0">
                      <SelectValue placeholder="选择模式">
                        {contact.mode === "auto"
                          ? "🤖 全自动回复"
                          : "🙋‍♂️ 半自动(弹窗候选)"}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="auto" label="🤖 全自动回复">
                        🤖 全自动回复
                      </SelectItem>
                      <SelectItem
                        value="semi-auto"
                        label="🙋‍♂️ 半自动(弹窗候选)"
                      >
                        🙋‍♂️ 半自动(弹窗候选)
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-4">
                  <Label className="flex items-center gap-2 font-bold text-lg uppercase tracking-wide">
                    <Zap size={18} className="text-primary" />
                    策略越权
                  </Label>
                  <Select
                      value={contact.sendStrategy || "global"}
                      onValueChange={(val) =>
                        updateContact(idx, { ...contact, sendStrategy: val as "global" | "clipboard" | "idle_send" | "force_send" })
                      }
                    >
                    <SelectTrigger className="bg-background brutalist-border brutalist-shadow-sm w-full text-left rounded-none h-12 font-bold focus:ring-0">
                      <SelectValue placeholder="选择策略">
                        {contact.sendStrategy === "clipboard"
                          ? "🔒 强制：仅复制"
                          : contact.sendStrategy === "idle_send"
                          ? "⏳ 强制：空闲发送"
                          : contact.sendStrategy === "force_send"
                          ? "⚡️ 强制：立即发送"
                          : "🌐 继承全局设置"}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="global" label="🌐 继承全局设置">
                        🌐 继承全局设置
                      </SelectItem>
                      <SelectItem value="clipboard" label="🔒 强制：仅复制">
                        🔒 强制：仅复制
                      </SelectItem>
                      <SelectItem value="idle_send" label="⏳ 强制：空闲发送">
                        ⏳ 强制：空闲发送
                      </SelectItem>
                      <SelectItem value="force_send" label="⚡️ 强制：立即发送">
                        ⚡️ 强制：立即发送
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-4 pt-4 border-t-2 border-border/20">
                <div className="flex items-center justify-between">
                  <Label className="font-bold text-lg uppercase tracking-wide">
                    人格注入与记忆隔离库 (System Prompt & Memory)
                  </Label>
                  <Button 
                    variant="outline" 
                    className="gap-2 brutalist-border brutalist-shadow-sm font-bold uppercase tracking-wider rounded-none h-10 px-4 hover:bg-accent hover:text-accent-foreground"
                    onClick={() => {
                      if (fileInputRef.current) {
                        // 动态绑定 idx 到 input 上，通过闭包或者重新生成 input 比较好
                        // 这里我们使用一个简单的技巧，给 input 增加一个 data-idx
                        fileInputRef.current.setAttribute('data-idx', idx.toString());
                        fileInputRef.current.click();
                      }
                    }}
                    disabled={analyzingIdx === idx}
                  >
                    {analyzingIdx === idx ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <UploadCloud size={16} />
                    )}
                    {analyzingIdx === idx ? "正在分析语料..." : "导入语料自动分析"}
                  </Button>
                </div>
                
                <div className="grid lg:grid-cols-2 gap-4 mb-4">
                  <div className="bg-accent/30 brutalist-border p-4">
                    <Label className="text-xs uppercase font-black text-muted-foreground mb-2 block">关系状态 (Relationship State)</Label>
                    <Input 
                      className="bg-background brutalist-border rounded-none h-10 font-bold focus-visible:ring-0" 
                      placeholder="例如：同事、普通朋友、暧昧对象"
                      value={contact.relationship?.relationship_state || ""}
                      onChange={(e) => updateContact(idx, { relationship: { ...contact.relationship!, relationship_state: e.target.value }})}
                    />
                  </div>
                  <div className="bg-accent/30 brutalist-border p-4">
                    <Label className="text-xs uppercase font-black text-muted-foreground mb-2 block">边界控制 (Tone Boundary)</Label>
                    <Input 
                      className="bg-background brutalist-border rounded-none h-10 font-bold focus-visible:ring-0" 
                      placeholder="例如：自然一点，不要突然太热情"
                      value={contact.relationship?.tone_boundary || ""}
                      onChange={(e) => updateContact(idx, { relationship: { ...contact.relationship!, tone_boundary: e.target.value }})}
                    />
                  </div>
                </div>

                <div className="relative">
                  <Textarea
                    className="min-h-[120px] bg-background brutalist-border brutalist-shadow-sm rounded-none focus-visible:ring-0 resize-none font-bold text-lg p-4 leading-relaxed text-foreground"
                    placeholder="输入该联系人的基础系统提示词 (System Prompt)..."
                    value={contact.prompt}
                    onChange={(e) => updateContact(idx, { prompt: e.target.value })}
                  />
                  <div className="absolute right-0 bottom-0 translate-y-full pt-2 text-sm font-black uppercase tracking-widest text-muted-foreground">
                    {contact.prompt.length} chars
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};
