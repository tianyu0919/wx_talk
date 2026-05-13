import React from "react";
import type { GlobalConfig } from "@/types";
import { KeyRound, Zap, Settings } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface GlobalSettingsProps {
  config: GlobalConfig;
  updateConfig: (config: GlobalConfig) => void;
}

export const GlobalSettings = ({ config, updateConfig }: GlobalSettingsProps) => {
  return (
    <div className="space-y-12 mt-0">
      <div className="mb-12 border-b-4 border-border pb-6 inline-block">
        <h2 className="text-5xl font-black tracking-tighter text-foreground mb-4 uppercase">
          系统偏好.
        </h2>
        <p className="text-foreground font-bold tracking-wide max-w-xl bg-accent p-2 brutalist-border brutalist-shadow-sm inline-block">
          配置您的大模型服务商与默认的自动化行为准则。
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-10">
        <Card className="bg-card brutalist-border brutalist-shadow rounded-none">
          <CardHeader className="border-b-4 border-border bg-muted p-6">
            <CardTitle className="flex items-center gap-3 text-2xl font-black text-foreground uppercase">
              <div className="p-2 bg-primary text-primary-foreground brutalist-border">
                <KeyRound size={24} />
              </div>
              大语言模型接入
            </CardTitle>
            <CardDescription className="font-bold text-foreground/80 mt-2">配置您的 API 密钥与首选模型</CardDescription>
          </CardHeader>
          <CardContent className="space-y-8 p-6">
            <div className="space-y-3">
              <Label className="font-bold text-lg uppercase tracking-wide">服务提供商 (Provider)</Label>
              <Select
                value={config.apiProvider}
                onValueChange={(val: "openai" | "anthropic") =>
                  updateConfig({ ...config, apiProvider: val })
                }
              >
                <SelectTrigger className="bg-background brutalist-border brutalist-shadow-sm w-full text-left rounded-none h-12 font-bold focus:ring-0">
                  <SelectValue placeholder="选择服务商">
                    {config.apiProvider === "openai"
                      ? "OpenAI (ChatGPT)"
                      : "Anthropic (Claude)"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent className="brutalist-border brutalist-shadow rounded-none font-bold">
                  <SelectItem value="openai" label="OpenAI (ChatGPT)">
                    OpenAI (ChatGPT)
                  </SelectItem>
                  <SelectItem value="anthropic" label="Anthropic (Claude)">
                    Anthropic (Claude)
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-3">
              <Label className="font-bold text-lg uppercase tracking-wide flex justify-between">
                <span>请求地址 (Base URL)</span>
                <span className="text-muted-foreground text-sm font-medium normal-case tracking-normal">可选</span>
              </Label>
              <Input
                className="bg-background brutalist-border brutalist-shadow-sm rounded-none h-12 font-bold focus-visible:ring-0 focus-visible:ring-offset-0"
                placeholder="例如: https://api.openai.com/v1"
                value={config.apiUrl || ""}
                onChange={(e) =>
                  updateConfig({ ...config, apiUrl: e.target.value })
                }
              />
              <p className="text-xs text-muted-foreground font-bold">
                留空则使用官方默认地址。支持代理地址或私有化部署地址。
              </p>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label className="font-bold text-lg uppercase tracking-wide">
                  发散度 (Temperature): {config.temperature !== undefined ? config.temperature : 0.7}
                </Label>
              </div>
              <input
                type="range"
                min="0"
                max="2"
                step="0.1"
                className="w-full h-3 bg-accent/30 brutalist-border appearance-none cursor-pointer"
                value={config.temperature !== undefined ? config.temperature : 0.7}
                onChange={(e) => updateConfig({ ...config, temperature: parseFloat(e.target.value) })}
              />
              <p className="text-sm font-bold text-muted-foreground">数值越高（接近2.0），回复越具有发散性、创造力和随机性；数值越低（接近0.0），回复越严谨、机械且符合逻辑。</p>
            </div>

            <div className="space-y-3">
              <Label className="font-bold text-lg uppercase tracking-wide">模型标识 (Model ID)</Label>
              <Input
                className="bg-background brutalist-border brutalist-shadow-sm rounded-none h-12 font-bold focus-visible:ring-0 focus-visible:ring-offset-0"
                placeholder="例如: gpt-4o"
                value={config.modelName}
                onChange={(e) =>
                  updateConfig({ ...config, modelName: e.target.value })
                }
              />
            </div>

            <div className="space-y-3">
              <Label className="font-bold text-lg uppercase tracking-wide">安全密钥 (API Key)</Label>
              <Input
                type="password"
                className="bg-background brutalist-border brutalist-shadow-sm rounded-none h-12 font-mono text-lg focus-visible:ring-0 focus-visible:ring-offset-0"
                placeholder="sk-..."
                value={config.apiKey}
                onChange={(e) =>
                  updateConfig({ ...config, apiKey: e.target.value })
                }
              />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card brutalist-border brutalist-shadow rounded-none">
          <CardHeader className="border-b-4 border-border bg-muted p-6">
            <CardTitle className="flex items-center gap-3 text-2xl font-black text-foreground uppercase">
              <div className="p-2 bg-primary text-primary-foreground brutalist-border">
                <Zap size={24} />
              </div>
              自动化行为准则
            </CardTitle>
            <CardDescription className="font-bold text-foreground/80 mt-2">定义 AI 接管微信时的默认操作模式</CardDescription>
          </CardHeader>
          <CardContent className="space-y-8 p-6">
            <div className="space-y-4">
              <Label className="font-bold text-lg uppercase tracking-wide">全局默认发送策略</Label>
              <Select
                value={config.defaultSendStrategy}
                onValueChange={(
                  val: "clipboard" | "idle_send" | "force_send"
                ) => updateConfig({ ...config, defaultSendStrategy: val })}
              >
                <SelectTrigger className="bg-background brutalist-border brutalist-shadow-sm w-full text-left rounded-none h-auto py-4 font-bold focus:ring-0">
                  <SelectValue placeholder="选择策略">
                    {config.defaultSendStrategy === "clipboard" &&
                      "🔒 仅复制到剪贴板"}
                    {config.defaultSendStrategy === "idle_send" &&
                      "⏳ 空闲时自动发送"}
                    {config.defaultSendStrategy === "force_send" &&
                      "⚡️ 立即抢占发送"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent className="brutalist-border brutalist-shadow rounded-none font-bold">
                  <SelectItem
                    value="clipboard"
                    label="🔒 仅复制到剪贴板"
                    className="py-3 focus:bg-secondary"
                  >
                    <div className="flex flex-col">
                      <span className="font-black text-foreground uppercase">
                        🔒 仅复制到剪贴板
                      </span>
                      <span className="text-sm font-medium mt-1">
                        最安全，不进行任何界面操作
                      </span>
                    </div>
                  </SelectItem>
                  <SelectItem
                    value="idle_send"
                    label="⏳ 空闲时自动发送"
                    className="py-3 focus:bg-primary focus:text-primary-foreground"
                  >
                    <div className="flex flex-col">
                      <span className="font-black uppercase">
                        ⏳ 空闲时自动发送 (推荐)
                      </span>
                      <span className="text-sm font-medium mt-1">
                        当鼠标键盘无操作时自动发送
                      </span>
                    </div>
                  </SelectItem>
                  <SelectItem
                    value="force_send"
                    label="⚡️ 立即抢占发送"
                    className="py-3 focus:bg-destructive focus:text-destructive-foreground"
                  >
                    <div className="flex flex-col">
                      <span className="font-black uppercase">
                        ⚡️ 立即抢占发送
                      </span>
                      <span className="text-sm font-medium mt-1">
                        可能会打断您当前的工作
                      </span>
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="bg-accent brutalist-border brutalist-shadow-sm p-5 flex gap-4 items-start">
              <div className="mt-1 bg-background p-1 brutalist-border">
                <Settings size={20} className="text-foreground" />
              </div>
              <p className="text-sm font-bold leading-relaxed text-foreground uppercase">
                此策略将被应用于所有未单独设置策略的联系人。UI
                自动化发送需要短暂接管鼠标焦点，请根据您的工作习惯合理选择。
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};