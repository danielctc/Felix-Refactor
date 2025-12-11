/// <reference lib="dom" />
import { useCallback, useEffect, useState } from "react";

interface NotificationConfig {
  title: string;
  body?: string;
  onClick?: () => void;
  icon?: string;
  tag?: string;
}

// Check if we're on a Chromium-based browser (Chrome, Edge, Brave, Opera, etc.)
function isChromiumBrowser(): boolean {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return false;
  }
  
  const userAgent = navigator.userAgent.toLowerCase();
  
  // Check for iOS or Android - exclude these
  const isIOS = /iphone|ipad|ipod/.test(userAgent);
  const isAndroid = /android/.test(userAgent);
  
  if (isIOS || isAndroid) {
    return false;
  }
  
  // Check for Chromium-based browsers
  const isChrome = /chrome/.test(userAgent) && !/edge/.test(userAgent);
  const isEdgeChromium = /edg\//.test(userAgent);
  const isOpera = /opr\//.test(userAgent);
  const isBrave = (navigator as any).brave !== undefined;
  
  return isChrome || isEdgeChromium || isOpera || isBrave;
}

export function useBrowserNotifications() {
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">("default");
  const [isSupported, setIsSupported] = useState(false);

  useEffect(() => {
    // Check if Notification API is supported and we're on Chromium desktop
    const supported = "Notification" in window && isChromiumBrowser();
    setIsSupported(supported);
    
    if (supported) {
      setPermission(Notification.permission);
    } else {
      setPermission("unsupported");
    }
  }, []);

  const requestPermission = useCallback(async () => {
    if (!isSupported) {
      return "unsupported" as const;
    }
    
    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      return result;
    } catch (error) {
      console.error("Failed to request notification permission:", error);
      return "denied" as NotificationPermission;
    }
  }, [isSupported]);

  const showNotification = useCallback(
    (config: NotificationConfig) => {
      if (!isSupported || permission !== "granted") {
        return null;
      }
      
      try {
        const notification = new Notification(config.title, {
          body: config.body,
          icon: config.icon || "/favicon.ico",
          badge: "/favicon.ico",
          tag: config.tag,
        });
        
        if (config.onClick) {
          notification.onclick = () => {
            config.onClick?.();
            notification.close();
          };
        }
        
        // Auto-close after 5 seconds
        setTimeout(() => notification.close(), 5000);
        
        return notification;
      } catch (error) {
        console.error("Failed to show notification:", error);
        return null;
      }
    },
    [isSupported, permission]
  );

  return {
    isSupported,
    permission,
    requestPermission,
    showNotification,
  };
}
