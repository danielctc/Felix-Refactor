import { useEffect, useRef } from 'react';

interface NotificationOptions {
  title: string;
  body: string;
  icon?: string;
  onClick?: () => void;
}

export const useBrowserNotifications = () => {
  const permissionGranted = useRef(false);

  useEffect(() => {
    // @ts-ignore - Browser API
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
      // @ts-ignore - Browser API
      Notification.requestPermission().then((permission) => {
        permissionGranted.current = permission === 'granted';
      });
      // @ts-ignore - Browser API
    } else if (typeof window !== 'undefined' && Notification.permission === 'granted') {
      permissionGranted.current = true;
    }
  }, []);

  const showNotification = ({ title, body, icon, onClick }: NotificationOptions) => {
    // @ts-ignore - Browser API
    if (typeof window === 'undefined' || !('Notification' in window)) {
      console.warn('Browser notifications not supported');
      return;
    }

    // @ts-ignore - Browser API
    if (Notification.permission === 'granted') {
      // @ts-ignore - Browser API
      const notification = new Notification(title, {
        body,
        icon: icon || '/lovable-uploads/favicon.ico',
        badge: '/lovable-uploads/favicon.ico',
        tag: `notification-${Date.now()}`,
        requireInteraction: false,
      });

      if (onClick) {
        notification.onclick = () => {
          // @ts-ignore - Browser API
          if (typeof window !== 'undefined') {
            // @ts-ignore - Browser API
            window.focus();
          }
          onClick();
          notification.close();
        };
      }

      setTimeout(() => notification.close(), 10000);
      // @ts-ignore - Browser API
    } else if (Notification.permission === 'default') {
      // @ts-ignore - Browser API
      Notification.requestPermission().then((permission) => {
        if (permission === 'granted') {
          showNotification({ title, body, icon, onClick });
        }
      });
    }
  };

  return { showNotification };
};
