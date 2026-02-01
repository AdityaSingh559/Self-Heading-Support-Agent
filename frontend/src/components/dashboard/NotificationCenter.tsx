import { Bell, X, CheckCircle, AlertTriangle, Info, Clock } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Badge } from '@/components/ui/badge';
import { useState } from 'react';

interface Notification {
  id: string;
  type: 'success' | 'warning' | 'error' | 'info';
  title: string;
  message: string;
  timestamp: Date;
  read: boolean;
}

const initialNotifications: Notification[] = [
  {
    id: 'notif-1',
    type: 'error',
    title: 'Critical: Checkout failures spike',
    message: '47 merchants affected by Stripe API mismatch. Immediate action recommended.',
    timestamp: new Date(Date.now() - 5 * 60000),
    read: false,
  },
  {
    id: 'notif-2',
    type: 'warning',
    title: 'Migration rollback triggered',
    message: 'Fashion Forward (merch-891) automatically rolled back due to data integrity issues.',
    timestamp: new Date(Date.now() - 15 * 60000),
    read: false,
  },
  {
    id: 'notif-3',
    type: 'success',
    title: 'Auto-resolved: Webhook failures',
    message: '12 webhook delivery issues automatically resolved by retry mechanism.',
    timestamp: new Date(Date.now() - 45 * 60000),
    read: false,
  },
  {
    id: 'notif-4',
    type: 'info',
    title: 'New pattern detected',
    message: 'Agent identified correlation between cart sync issues and outdated documentation.',
    timestamp: new Date(Date.now() - 2 * 60 * 60000),
    read: true,
  },
  {
    id: 'notif-5',
    type: 'success',
    title: 'Action executed successfully',
    message: 'Proactive webhook reconfiguration notice sent to 23 merchants.',
    timestamp: new Date(Date.now() - 3 * 60 * 60000),
    read: true,
  },
];

const typeIcons = {
  success: CheckCircle,
  warning: AlertTriangle,
  error: AlertTriangle,
  info: Info,
};

const typeColors = {
  success: 'text-success bg-success/10',
  warning: 'text-warning bg-warning/10',
  error: 'text-critical bg-critical/10',
  info: 'text-info bg-info/10',
};

export function NotificationCenter() {
  const [notifications, setNotifications] = useState(initialNotifications);
  const [isOpen, setIsOpen] = useState(false);

  const unreadCount = notifications.filter(n => !n.read).length;

  const markAsRead = (id: string) => {
    setNotifications(prev =>
      prev.map(n => (n.id === id ? { ...n, read: true } : n))
    );
  };

  const markAllAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  const dismissNotification = (id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  const formatTime = (date: Date) => {
    const now = new Date();
    const diff = Math.floor((now.getTime() - date.getTime()) / 60000);
    if (diff < 1) return 'Just now';
    if (diff < 60) return `${diff}m ago`;
    if (diff < 1440) return `${Math.floor(diff / 60)}h ago`;
    return `${Math.floor(diff / 1440)}d ago`;
  };

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="w-5 h-5" />
          {unreadCount > 0 && (
            <Badge className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 bg-critical text-critical-foreground text-xs">
              {unreadCount}
            </Badge>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent className="w-[400px] sm:w-[450px] glass-panel-elevated border-border p-0">
        <SheetHeader className="p-4 border-b border-border">
          <div className="flex items-center justify-between">
            <SheetTitle className="text-foreground">Notifications</SheetTitle>
            {unreadCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={markAllAsRead}
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                Mark all as read
              </Button>
            )}
          </div>
        </SheetHeader>

        <div className="overflow-y-auto max-h-[calc(100vh-120px)] scrollbar-thin">
          {notifications.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">
              <Bell className="w-12 h-12 mx-auto mb-3 opacity-20" />
              <p>No notifications</p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {notifications.map((notification) => {
                const Icon = typeIcons[notification.type];
                return (
                  <div
                    key={notification.id}
                    className={cn(
                      "p-4 hover:bg-accent/50 transition-colors cursor-pointer",
                      !notification.read && "bg-primary/5"
                    )}
                    onClick={() => markAsRead(notification.id)}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={cn(
                          "w-8 h-8 rounded-lg flex items-center justify-center shrink-0",
                          typeColors[notification.type]
                        )}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className={cn(
                            "text-sm",
                            notification.read ? "text-muted-foreground" : "text-foreground font-medium"
                          )}>
                            {notification.title}
                          </h4>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              dismissNotification(notification.id);
                            }}
                            className="text-muted-foreground hover:text-foreground p-1 -m-1"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                          {notification.message}
                        </p>
                        <div className="flex items-center gap-1.5 mt-2 text-xs text-muted-foreground">
                          <Clock className="w-3 h-3" />
                          {formatTime(notification.timestamp)}
                          {!notification.read && (
                            <span className="w-1.5 h-1.5 rounded-full bg-primary ml-2" />
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
