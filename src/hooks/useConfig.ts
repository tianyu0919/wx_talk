import { useState, useEffect } from "react";
import type { GlobalConfig } from "../types";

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

const initialConfig: GlobalConfig = {
  apiProvider: "openai",
  apiUrl: "",
  apiKey: "",
  modelName: "gpt-4o",
  defaultSendStrategy: "clipboard",
  contacts: [],
};

export const useConfig = () => {
  const [config, setConfig] = useState<GlobalConfig>(initialConfig);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    if (ipcRenderer) {
      ipcRenderer.invoke("get-config").then((savedConfig: GlobalConfig) => {
        if (isMounted) {
          if (savedConfig) {
            setConfig(savedConfig);
          }
          setLoading(false);
        }
      });
    } else {
      setTimeout(() => {
        if (isMounted) setLoading(false);
      }, 0);
    }
    return () => {
      isMounted = false;
    };
  }, []);

  const updateConfig = (newConfig: GlobalConfig) => {
    setConfig(newConfig);
    if (ipcRenderer) {
      ipcRenderer.invoke("set-config", newConfig);
    }
  };

  return { config, updateConfig, loading };
};
