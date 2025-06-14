// src/features/battle/interfaces/INotificationService.ts

/**
 * Interface for notification operations
 * Abstracts the toast notification system to follow Dependency Inversion Principle
 */
export interface INotificationService {
  /**
   * Display a notification to the user
   * @param options Notification options
   */
  notify(options: { 
    title: string; 
    description?: string; 
    variant?: "default" | "destructive";
    duration?: number 
  }): void;
}
