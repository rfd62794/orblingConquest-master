"use client";

import { useEffect, useState } from "react";
import { useSettingsStore } from "@/features/settings/useSettingsStore";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Icons } from "@/components/icons";

export default function AutoBattleToggle({ desktop = false }: { desktop?: boolean }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const isAutoBattleEnabled = useSettingsStore((state) => state.isAutoBattleEnabled);
  const setIsAutoBattleEnabled = useSettingsStore((state) => state.setIsAutoBattleEnabled);
  const id = desktop ? "auto-battle-toggle-desktop" : "auto-battle-toggle-mobile";

  if (!mounted) return null;

  return (
    <div className={`flex items-center space-x-2${desktop ? '' : ' mt-2'}`} title="Auto-Battle remains enabled for all battles until turned off here.">
      <Label htmlFor={id} className="cursor-pointer">
        <Icons.Sparkles className="h-5 w-5 text-primary" />
      </Label>
      <Switch
        id={id}
        checked={isAutoBattleEnabled}
        onCheckedChange={setIsAutoBattleEnabled}
        aria-label="Toggle Auto-Battle"
      />
      <span className="text-xs text-muted-foreground">Auto-Battle</span>
    </div>
  );
}
