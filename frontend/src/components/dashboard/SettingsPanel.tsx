import { useState } from 'react';
import { 
  Settings, 
  Bell, 
  Shield, 
  Zap, 
  Users, 
  FileText, 
  Moon, 
  Sun,
  Volume2,
  VolumeX,
  Mail,
  Slack,
  Clock,
  AlertTriangle
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';

interface SettingsState {
  // Notifications
  soundEnabled: boolean;
  emailNotifications: boolean;
  slackIntegration: boolean;
  criticalAlertsOnly: boolean;
  
  // Agent Behavior
  autoExecuteLowRisk: boolean;
  confidenceThreshold: number;
  escalationDelay: number;
  
  // Display
  darkMode: boolean;
  compactView: boolean;
  refreshInterval: number;
  
  // Safety
  requireApprovalAbove: string;
  maxAutoActions: number;
  auditLogRetention: number;
}

export function SettingsPanel() {
  const [isOpen, setIsOpen] = useState(false);
  const [settings, setSettings] = useState<SettingsState>({
    soundEnabled: true,
    emailNotifications: true,
    slackIntegration: false,
    criticalAlertsOnly: false,
    autoExecuteLowRisk: false,
    confidenceThreshold: 85,
    escalationDelay: 5,
    darkMode: true,
    compactView: false,
    refreshInterval: 30,
    requireApprovalAbove: 'medium',
    maxAutoActions: 10,
    auditLogRetention: 90,
  });

  const updateSetting = <K extends keyof SettingsState>(key: K, value: SettingsState[K]) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon">
          <Settings className="w-5 h-5" />
        </Button>
      </SheetTrigger>
      <SheetContent className="w-[400px] sm:w-[500px] glass-panel-elevated border-border p-0 overflow-y-auto">
        <SheetHeader className="p-4 border-b border-border sticky top-0 bg-card/95 backdrop-blur-xl z-10">
          <SheetTitle className="text-foreground flex items-center gap-2">
            <Settings className="w-5 h-5" />
            Agent Settings
          </SheetTitle>
        </SheetHeader>

        <div className="p-4 space-y-6">
          {/* Notification Settings */}
          <section className="space-y-4">
            <h3 className="text-sm font-medium text-foreground flex items-center gap-2">
              <Bell className="w-4 h-4 text-primary" />
              Notifications
            </h3>
            
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {settings.soundEnabled ? <Volume2 className="w-4 h-4 text-muted-foreground" /> : <VolumeX className="w-4 h-4 text-muted-foreground" />}
                  <Label htmlFor="sound" className="text-sm">Sound alerts</Label>
                </div>
                <Switch
                  id="sound"
                  checked={settings.soundEnabled}
                  onCheckedChange={(v) => updateSetting('soundEnabled', v)}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-muted-foreground" />
                  <Label htmlFor="email" className="text-sm">Email notifications</Label>
                </div>
                <Switch
                  id="email"
                  checked={settings.emailNotifications}
                  onCheckedChange={(v) => updateSetting('emailNotifications', v)}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Slack className="w-4 h-4 text-muted-foreground" />
                  <Label htmlFor="slack" className="text-sm">Slack integration</Label>
                </div>
                <Switch
                  id="slack"
                  checked={settings.slackIntegration}
                  onCheckedChange={(v) => updateSetting('slackIntegration', v)}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-muted-foreground" />
                  <Label htmlFor="critical" className="text-sm">Critical alerts only</Label>
                </div>
                <Switch
                  id="critical"
                  checked={settings.criticalAlertsOnly}
                  onCheckedChange={(v) => updateSetting('criticalAlertsOnly', v)}
                />
              </div>
            </div>
          </section>

          <Separator />

          {/* Agent Behavior */}
          <section className="space-y-4">
            <h3 className="text-sm font-medium text-foreground flex items-center gap-2">
              <Zap className="w-4 h-4 text-primary" />
              Agent Behavior
            </h3>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label htmlFor="autoexec" className="text-sm">Auto-execute low risk actions</Label>
                  <p className="text-xs text-muted-foreground mt-0.5">Allow agent to act without approval for low-risk items</p>
                </div>
                <Switch
                  id="autoexec"
                  checked={settings.autoExecuteLowRisk}
                  onCheckedChange={(v) => updateSetting('autoExecuteLowRisk', v)}
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-sm">Confidence threshold</Label>
                  <span className="text-sm font-mono text-primary">{settings.confidenceThreshold}%</span>
                </div>
                <Slider
                  value={[settings.confidenceThreshold]}
                  onValueChange={([v]) => updateSetting('confidenceThreshold', v)}
                  min={50}
                  max={99}
                  step={1}
                  className="w-full"
                />
                <p className="text-xs text-muted-foreground">Minimum confidence required to propose actions</p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-sm">Escalation delay</Label>
                  <span className="text-sm font-mono text-primary">{settings.escalationDelay} min</span>
                </div>
                <Slider
                  value={[settings.escalationDelay]}
                  onValueChange={([v]) => updateSetting('escalationDelay', v)}
                  min={1}
                  max={30}
                  step={1}
                  className="w-full"
                />
                <p className="text-xs text-muted-foreground">Wait time before escalating unresolved issues</p>
              </div>
            </div>
          </section>

          <Separator />

          {/* Safety Controls */}
          <section className="space-y-4">
            <h3 className="text-sm font-medium text-foreground flex items-center gap-2">
              <Shield className="w-4 h-4 text-primary" />
              Safety Controls
            </h3>
            
            <div className="space-y-4">
              <div className="space-y-2">
                <Label className="text-sm">Require approval for risk level</Label>
                <Select
                  value={settings.requireApprovalAbove}
                  onValueChange={(v) => updateSetting('requireApprovalAbove', v)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low and above</SelectItem>
                    <SelectItem value="medium">Medium and above</SelectItem>
                    <SelectItem value="high">High and above</SelectItem>
                    <SelectItem value="critical">Critical only</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-sm">Max auto-actions per hour</Label>
                  <span className="text-sm font-mono text-primary">{settings.maxAutoActions}</span>
                </div>
                <Slider
                  value={[settings.maxAutoActions]}
                  onValueChange={([v]) => updateSetting('maxAutoActions', v)}
                  min={1}
                  max={50}
                  step={1}
                  className="w-full"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-sm">Audit log retention</Label>
                <Select
                  value={settings.auditLogRetention.toString()}
                  onValueChange={(v) => updateSetting('auditLogRetention', parseInt(v))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="30">30 days</SelectItem>
                    <SelectItem value="60">60 days</SelectItem>
                    <SelectItem value="90">90 days</SelectItem>
                    <SelectItem value="180">180 days</SelectItem>
                    <SelectItem value="365">1 year</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </section>

          <Separator />

          {/* Display Settings */}
          <section className="space-y-4">
            <h3 className="text-sm font-medium text-foreground flex items-center gap-2">
              <Moon className="w-4 h-4 text-primary" />
              Display
            </h3>
            
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-muted-foreground" />
                  <Label htmlFor="compact" className="text-sm">Compact view</Label>
                </div>
                <Switch
                  id="compact"
                  checked={settings.compactView}
                  onCheckedChange={(v) => updateSetting('compactView', v)}
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-muted-foreground" />
                    <Label className="text-sm">Refresh interval</Label>
                  </div>
                  <span className="text-sm font-mono text-primary">{settings.refreshInterval}s</span>
                </div>
                <Slider
                  value={[settings.refreshInterval]}
                  onValueChange={([v]) => updateSetting('refreshInterval', v)}
                  min={5}
                  max={120}
                  step={5}
                  className="w-full"
                />
              </div>
            </div>
          </section>

          <div className="pt-4 flex gap-3">
            <Button variant="ghost" className="flex-1" onClick={() => setIsOpen(false)}>
              Cancel
            </Button>
            <Button className="flex-1" onClick={() => setIsOpen(false)}>
              Save Changes
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
