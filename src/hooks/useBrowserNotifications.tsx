/// <reference lib="dom" />
import React, { useEffect, useRef } from 'react';
import { toast } from '@/hooks/use-toast';
import { ToastAction } from '@/components/ui/toast';

interface BrowserNotificationOptions {
  title: string;
  body: string;
  icon?: string;
  onClick?: () => void;
  showToastFallback?: boolean;
}

const isNotificationSupported = (): boolean => {
  try {
    return typeof window !== 'undefined' && 'Notification' in window;
  } catch (error: unknown) {
    console.warn('Notification API check failed:', error);
    return false;
  }
};

const getNotificationPermission = (): 'default' | 'denied' | 'granted' | null => {
  try {
    if (isNotificationSupported()) {
      return Notification.permission;
    }
  } catch (error: unknown) {
    console.warn('Failed to get notification permission:', error);
  }
  return null;
};

export const useBrowserNotifications = () => {
  const permissionGranted = useRef(false);

  useEffect(() => {
    try {
      const permission = getNotificationPermission();
      if (permission === 'default' && isNotificationSupported()) {
        Notification.requestPermission().then((perm) => {
          permissionGranted.current = perm === 'granted';
        }).catch((error: unknown) => {
          console.warn('Failed to request notification permission:', error);
        });
      } else if (permission === 'granted') {
        permissionGranted.current = true;
      }
    } catch (error: unknown) {
      console.warn('Notification initialization failed:', error);
    }
  }, []);

  const showToastNotification = ({ title, body, onClick }: BrowserNotificationOptions) => {
    toast({
      title,
      description: body,
      duration: 10000,
      action: onClick ? (
        <ToastAction altText="View" onClick={onClick}>
          View
        </ToastAction>
      ) : undefined,
    });
  };

  const showNotification = ({ title, body, icon, onClick, showToastFallback = true }: BrowserNotificationOptions) => {
    // If notifications not supported, use toast fallback
    if (!isNotificationSupported()) {
      console.warn('Browser notifications not supported, using toast fallback');
      if (showToastFallback) {
        showToastNotification({ title, body, onClick });
      }
      return;
    }

    try {
      const permission = getNotificationPermission();
      
      if (permission === 'granted') {
        const notification = new Notification(title, {
          body,
          icon: icon || '/lovable-uploads/favicon.ico',
          badge: '/lovable-uploads/favicon.ico',
          tag: `notification-${Date.now()}`,
          requireInteraction: false,
        });

        if (onClick) {
          notification.onclick = () => {
            if (typeof window !== 'undefined') {
              window.focus();
            }
            onClick();
            notification.close();
          };
        }

        setTimeout(() => notification.close(), 10000);
      } else if (permission === 'default') {
        Notification.requestPermission().then((perm) => {
          if (perm === 'granted') {
            showNotification({ title, body, icon, onClick, showToastFallback });
          } else if (showToastFallback) {
            showToastNotification({ title, body, onClick });
          }
        }).catch((error: unknown) => {
          console.warn('Failed to request notification permission:', error);
          if (showToastFallback) {
            showToastNotification({ title, body, onClick });
          }
        });
      } else if (permission === 'denied' && showToastFallback) {
        showToastNotification({ title, body, onClick });
      }
    } catch (error: unknown) {
      console.warn('Failed to show notification:', error);
      if (showToastFallback) {
        showToastNotification({ title, body, onClick });
      }
    }
  };

  return { showNotification };
};
