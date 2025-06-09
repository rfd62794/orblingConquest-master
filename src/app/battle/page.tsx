
"use client";

import React, { useEffect } from "react"; // Removed useState as isActivelyExploring is not needed
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Icons } from "@/components/icons";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useBattleLogic } from "@/features/battle/hooks/useBattleLogic";
import { useSettingsStore } from "@/features/settings/useSettingsStore";
import { ConditionalImage } from "@/components/ui/conditional-image";
import { OrblingBattleCard } from "@/features/battle/components/battle/OrblingBattleCard";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useBattleStateStore } from "@/features/battle/services/BattleStateService"; // For resetting state

export default function BattlePage() {
  const router = useRouter();
  const {
    playerParty, // Renamed from battlePlayerParty for clarity
    enemyParty,  // Renamed from battleEnemyParty
    battleLog,
    turnQueue,
    activePlayerOrbling, // This is the current actor if it's player's manual turn
    selectedTarget,
    isTargeting,
    gameOver,
    battleOutcome,
    // battleOutcome, // Not directly used in UI here, ExplorePage handles summary
    showActionButtons,
    roundCount,
    // initializeBattle, // Not called directly from BattlePage anymore; ExplorePage initializes
    onAttackClick,
    onTargetSelect,
    onDefendClick,
    onPassTurnClick,
    currentActorForDisplay,
    updateOrblingName,
    isProcessingTurn,
    isBattleReady,
  } = useBattleLogic();

  // Use global persistent auto-battle toggle
  const isAutoBattleEnabled = useSettingsStore((state) => state.isAutoBattleEnabled);
  const setIsAutoBattleEnabled = useSettingsStore((state) => state.setIsAutoBattleEnabled);

  const resetBattleStateInStore = useBattleStateStore(state => state.resetBattleState);


  useEffect(() => {
    // If the battle page is loaded but the battle isn't ready (e.g., direct navigation or refresh)
    // and it's not already game over, redirect to explore.
    // This ensures the battle setup flow via ExplorePage is followed.
    if (!isBattleReady && !gameOver) {
      // console.warn("[BattlePage] Battle not ready and not game over, redirecting to /explore.");
      router.replace('/explore'); // Use replace to avoid adding to history stack
    }
  }, [isBattleReady, gameOver, router]);

  const handleReturnToNexus = () => {
    // It's good practice to reset the battle state when leaving the page
    // if the battle is truly over or if the user is explicitly choosing to leave.
    // BattleOutcomeService might already save relevant data, but resetting UI state is clean.
    resetBattleStateInStore(); // Reset Zustand state
    router.push('/explore');
  };

  if (!isBattleReady && !gameOver) {
    // This will show briefly before the useEffect redirect kicks in, or if redirect fails.
    return <div className="container mx-auto p-8 text-center">Loading battle state... If this persists, please return to Explore.</div>;
  }

  // Determine action card description
  let actionCardDescription = "Select an action.";
  if (gameOver) {
    actionCardDescription = gameOver === "player_win" ? "Battle Won! Rewards processed." : "You were defeated.";
  } else if (currentActorForDisplay) {
    if (currentActorForDisplay.isPlayer) {
      if (isAutoBattleEnabled) {
        actionCardDescription = `Auto-battle: ${currentActorForDisplay.name} processing...`;
      } else if (isTargeting && activePlayerOrbling) {
        actionCardDescription = `Choose an enemy for ${activePlayerOrbling.name} to attack.`;
      } else if (showActionButtons) {
        actionCardDescription = "Select an action for your Orbling.";
      } else {
        actionCardDescription = `Preparing ${currentActorForDisplay.name}'s turn...`;
      }
    } else { // Enemy turn
      actionCardDescription = `The enemy ${currentActorForDisplay.name} is contemplating their move...`;
    }
  } else if (turnQueue.length === 0 && !gameOver) {
    actionCardDescription = "Loading participants...";
  } else if (!gameOver) {
    actionCardDescription = "Preparing next turn...";
  }


  return (
    <div className="container mx-auto px-4 py-8 sm:py-12 lg:py-16">
      <PageHeader
        title="Combat Encounter!"
        description={`Location: The Glade. Turn order is determined by Speed (SPD).`}
      />

      <Card className="mb-8">
        <CardHeader>
          <div className="flex justify-between items-start">
            <div>
              <CardTitle className="font-headline flex items-center gap-2">
                <Icons.Battle className="h-6 w-6 text-destructive" /> Combat Zone
              </CardTitle>
              <CardDescription className="mt-1">
                {isTargeting && activePlayerOrbling ? `Select a target for ${activePlayerOrbling.name}.` :
                  !gameOver && currentActorForDisplay ? `${currentActorForDisplay.name}'s turn.` :
                    gameOver ? "The battle has concluded." : turnQueue.length === 0 ? "Loading participants..." : "Preparing..."}
              </CardDescription>
            </div>
            <div className="flex flex-col items-end gap-2">
                {!gameOver && (
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="auto-battle-switch-main"
                      checked={isAutoBattleEnabled}
                      onCheckedChange={setIsAutoBattleEnabled}
                      disabled={isProcessingTurn || !!gameOver}
                    />
                    <Label htmlFor="auto-battle-switch-main" className="text-sm whitespace-nowrap">
                      Auto-Battle {isAutoBattleEnabled ? "ON" : "OFF"}
                    </Label>
                  </div>
                )}
                {gameOver && (
  <>
    <Badge variant={gameOver === "player_win" ? "default" : "destructive"} className="text-lg">
      {gameOver === "player_win" ? "Victory!" : "Defeat!"}
    </Badge>
    {gameOver === "player_win" && battleOutcome && (
      <div className="mt-4 p-4 rounded bg-green-50 border border-green-200 text-green-900 min-w-[220px]">
        <div className="font-bold mb-2">Rewards</div>
        <div>Total XP: {battleOutcome.totalXpAwarded}</div>
        <div>Total RP: {battleOutcome.totalRpAwarded}</div>
        <div className="mt-2">
          <div className="font-semibold">Level Up Results:</div>
          <ul>
            {battleOutcome.individualResults.map(result => (
              <li key={result.id}>
                {result.name}: {result.didLevelUp ? `Leveled up to ${result.newLevel}!` : `+${result.xpGained} XP, +${result.rpGained} RP`}
              </li>
            ))}
          </ul>
        </div>
      </div>
    )}
  </>
)}
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-4">
          <div className="relative min-h-[300px] bg-background border-2 border-dashed border-border rounded-lg p-4 overflow-hidden">
            <div className="flex justify-between items-start h-full w-full">
              <div className="flex flex-col gap-2 sm:gap-3 z-10">
                {playerParty.map((orbling) => (
                  <OrblingBattleCard
                    key={`player-${orbling.id}`}
                    orbling={orbling}
                    isDefeated={orbling.currentHp <= 0}
                    isCurrentActor={currentActorForDisplay?.id === orbling.id && !gameOver}
                    updateOrblingName={updateOrblingName}
                  />
                ))}
              </div>
              <div className="flex flex-col gap-2 sm:gap-3 z-10">
                {enemyParty.map((orbling) => (
                  <OrblingBattleCard
                    key={`enemy-${orbling.id}`}
                    orbling={orbling}
                    isDefeated={orbling.currentHp <= 0}
                    isTargetable={isTargeting && activePlayerOrbling?.isPlayer === true && orbling.currentHp > 0 && !orbling.isPlayer && !gameOver}
                    isSelected={selectedTarget?.id === orbling.id && !gameOver}
                    onClick={() => onTargetSelect(orbling)}
                    isCurrentActor={currentActorForDisplay?.id === orbling.id && !gameOver}
                    updateOrblingName={updateOrblingName}
                  />
                ))}
              </div>
            </div>

            {!gameOver && turnQueue.length > 0 && (
              <div className="absolute inset-0 flex flex-col items-center justify-center z-0">
                <div className="bg-card/70 p-3 rounded-lg shadow-md text-center">
                  <p className="font-headline text-xl mb-1">Round: {roundCount}</p>
                  <p className="text-xs font-semibold mb-1">Turn Order (Living):</p>
                  <div className="flex flex-col gap-0.5 text-xs">
                    {turnQueue.filter(o => o.currentHp > 0).map((o) => (
                      <span
                        key={`${o.id}-turnqueue`}
                        className={`
                                      ${o.id === currentActorForDisplay?.id && !gameOver ? 'font-bold text-primary' : 'text-muted-foreground'}
                                  `}
                      >
                        {o.name} ({o.isPlayer ? 'P' : 'E'})
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}
            <ConditionalImage
              src="https://placehold.co/1200x400.png"
              alt="Battle Arena Background"
              fill
              sizes="100vw"
              style={{ objectFit: "cover" }}
              className="opacity-20 -z-10"
              data-ai-hint="battle arena fantasy"
            />
          </div>
          <Separator className="my-6" />
          {gameOver && (
            <div className="text-center">
              <Button onClick={handleReturnToNexus} size="lg">Return to Expedition Nexus</Button>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid md:grid-cols-2 gap-8">
        <Card>
          <CardHeader>
            <CardTitle className="font-headline">
              {activePlayerOrbling && !gameOver && !isTargeting ? `Your Turn: ${activePlayerOrbling.name}` :
                isTargeting && !gameOver && activePlayerOrbling ? `Targeting for ${activePlayerOrbling.name}...` :
                  gameOver ? "Battle Over" :
                    currentActorForDisplay && !currentActorForDisplay.isPlayer && !gameOver ? `Enemy Turn: ${currentActorForDisplay.name}` :
                      "Awaiting Action"}
            </CardTitle>
            <CardDescription>
              {actionCardDescription}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              <Button
                className="w-full"
                onClick={onAttackClick}
                disabled={!showActionButtons || !activePlayerOrbling || !!gameOver || isTargeting || isAutoBattleEnabled || isProcessingTurn}
              >
                <Icons.Warrior className="mr-2" />Attack
              </Button>
              <Button
                className="w-full"
                onClick={() => {/* TODO: Replace with skill modal/handler */ alert('Skill action coming soon!'); }}
                disabled={!showActionButtons || !activePlayerOrbling || !!gameOver || isTargeting || isAutoBattleEnabled || isProcessingTurn}
              >
                <Icons.SkillActive className="mr-2" />Skill
              </Button>
              <Button
                className="w-full"
                onClick={onDefendClick}
                disabled={!showActionButtons || !activePlayerOrbling || !!gameOver || isTargeting || isAutoBattleEnabled || isProcessingTurn}
              >
                <Icons.Knight className="mr-2" />Defend
              </Button>
              <Button
                className="w-full"
                onClick={onPassTurnClick}
                disabled={!showActionButtons || !activePlayerOrbling || !!gameOver || isTargeting || isAutoBattleEnabled || isProcessingTurn}
              >
                <Icons.Download className="mr-2" />Pass
              </Button>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="font-headline">Battle Log</CardTitle>
            <CardDescription>Events of the battle.</CardDescription>
          </CardHeader>
          <CardContent className="h-[150px] overflow-y-auto bg-muted/30 p-3 rounded-md text-sm space-y-1.5">
            {battleLog.map((log, index) => (
              <p key={index} className="leading-tight">{log}</p>
            ))}
          </CardContent>
        </Card>
      </div>
            <Button
              className="w-full"
              onClick={() => {/* TODO: Replace with skill modal/handler */ alert('Skill action coming soon!'); }}
              disabled={!showActionButtons || !activePlayerOrbling || !!gameOver || isTargeting || isAutoBattleEnabled || isProcessingTurn}
            >
              <Icons.SkillActive className="mr-2" />Skill
            </Button>
            <Button
              className="w-full"
              onClick={onDefendClick}
              disabled={!showActionButtons || !activePlayerOrbling || !!gameOver || isTargeting || isAutoBattleEnabled || isProcessingTurn}
            >
              <Icons.Knight className="mr-2" />Defend
            </Button>
            <Button
              className="w-full"
              onClick={onPassTurnClick}
              disabled={!showActionButtons || !activePlayerOrbling || !!gameOver || isTargeting || isAutoBattleEnabled || isProcessingTurn}
            >
              <Icons.Download className="mr-2" />Pass
            </Button>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="font-headline">Battle Log</CardTitle>
          <CardDescription>Events of the battle.</CardDescription>
        </CardHeader>
        <CardContent className="h-[150px] overflow-y-auto bg-muted/30 p-3 rounded-md text-sm space-y-1.5">
          {battleLog.map((log, index) => (
            <p key={index} className="leading-tight">{log}</p>
          ))}
        </CardContent>
      </Card>
    </div>
  </div>
);
}

    