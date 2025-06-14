// src/features/battle/services/BattleNotificationService.ts
import type { INotificationService } from '../interfaces/INotificationService';

/**
 * Concrete implementation of INotificationService
 * Handles battle-related notifications following Single Responsibility Principle
 */
export class BattleNotificationService implements INotificationService {
  private toast: (options: { 
    title: string; 
    description?: string; 
    variant?: "default" | "destructive";
    duration?: number 
  }) => void;

  /**
   * Constructor for BattleNotificationService
   * @param toast Toast function from UI library
   */
  constructor(
    toast: (options: { 
      title: string; 
      description?: string; 
      variant?: "default" | "destructive";
      duration?: number 
    }) => void
  ) {
    this.toast = toast;
  }

  /**
   * Display a notification to the user
   * @param options Notification options
   */
  public notify(options: { 
    title: string; 
    description?: string; 
    variant?: "default" | "destructive";
    duration?: number 
  }): void {
    this.toast(options);
  }
}
