import { useEffect, useRef } from 'react';

interface NotificationOptions {
  title: string;
  body: string;
  icon?: string;
  onClick?: () => void;
}

const isNotificationSupported = (): boolean => {
  try {
    return typeof window !== 'undefined' && 'Notification' in window;
  } catch (error) {
    console.warn('Notification API check failed:', error);
    return false;
  }
};

const getNotificationPermission = (): NotificationPermission | null => {
  try {
    if (isNotificationSupported()) {
      return Notification.permission;
    }
  } catch (error) {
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
        }).catch((error) => {
          console.warn('Failed to request notification permission:', error);
        });
      } else if (permission === 'granted') {
        permissionGranted.current = true;
      }
    } catch (error) {
      console.warn('Notification initialization failed:', error);
    }
  }, []);

  const showNotification = ({ title, body, icon, onClick }: NotificationOptions) => {
    if (!isNotificationSupported()) {
      console.warn('Browser notifications not supported');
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
            showNotification({ title, body, icon, onClick });
          }
        }).catch((error) => {
          console.warn('Failed to request notification permission:', error);
        });
      }
    } catch (error) {
      console.warn('Failed to show notification:', error);
    }
  };

  return { showNotification };
};
