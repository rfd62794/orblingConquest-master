// src/services/PlayerInventoryManager.ts

import { PlayerMaterial, PlayerItem } from '../types/PlayerInventory'; // Assuming you have these types defined

interface InventoryState {
    materials: PlayerMaterial[];
    items: PlayerItem[];
    gold: number;
}

class PlayerInventoryManager {
    private inventory: InventoryState = {
        materials: [],
        items: [],
        gold: 0,
    };
    private static STORAGE_KEY = 'player_inventory';

    constructor(initialState?: InventoryState) {
        if (initialState) {
            this.inventory = initialState;
        } else {
            this.loadFromStorage();
        }
    }

    /**
     * Save the current inventory state to localStorage
     */
    saveToStorage(): void {
        if (typeof window !== 'undefined' && window.localStorage) {
            window.localStorage.setItem(PlayerInventoryManager.STORAGE_KEY, JSON.stringify(this.inventory));
        }
    }

    /**
     * Load the inventory state from localStorage, if present
     */
    loadFromStorage(): void {
        if (typeof window !== 'undefined' && window.localStorage) {
            const data = window.localStorage.getItem(PlayerInventoryManager.STORAGE_KEY);
            if (data) {
                try {
                    this.inventory = JSON.parse(data);
                } catch {
                    // Fallback to default inventory if parse fails
                    this.inventory = { materials: [], items: [], gold: 0 };
                }
            }
        }
    }

    // Materials
    addMaterial(name: string, quantity: number): void {
        const idx = this.inventory.materials.findIndex(m => m.name === name);
        let newMaterials;
        if (idx !== -1) {
            newMaterials = this.inventory.materials.map((m, i) =>
                i === idx ? { ...m, quantity: m.quantity + quantity } : m
            );
        } else {
            newMaterials = [...this.inventory.materials, { name, quantity }];
        }
        this.inventory = { ...this.inventory, materials: newMaterials };
        this.saveToStorage();
    }

    removeMaterial(name: string, quantity: number): boolean {
        const idx = this.inventory.materials.findIndex(m => m.name === name);
        if (idx === -1) return false;
        const material = this.inventory.materials[idx];
        if (material.quantity < quantity) return false;
        let newMaterials;
        if (material.quantity === quantity) {
            newMaterials = [
                ...this.inventory.materials.slice(0, idx),
                ...this.inventory.materials.slice(idx + 1)
            ];
        } else {
            newMaterials = this.inventory.materials.map((m, i) =>
                i === idx ? { ...m, quantity: m.quantity - quantity } : m
            );
        }
        this.inventory = { ...this.inventory, materials: newMaterials };
        this.saveToStorage();
        return true;
    }

    getMaterialQuantity(name: string): number {
        const material = this.inventory.materials.find(m => m.name === name);
        return material ? material.quantity : 0;
    }

    hasMaterials(materials: { name: string; quantity: number }[]): boolean {
        for (const requiredMaterial of materials) {
            if (this.getMaterialQuantity(requiredMaterial.name) < requiredMaterial.quantity) {
                return false;
            }
        }
        return true;
    }

    // Items (assuming items are distinct from materials but managed similarly)
    addItem(name: string, quantity: number): void {
        const idx = this.inventory.items.findIndex(item => item.name === name);
        let newItems;
        if (idx !== -1) {
            newItems = this.inventory.items.map((item, i) =>
                i === idx ? { ...item, quantity: item.quantity + quantity } : item
            );
        } else {
            newItems = [...this.inventory.items, { name, quantity }];
        }
        this.inventory = { ...this.inventory, items: newItems };
        this.saveToStorage();
    }

    removeItem(name: string, quantity: number): boolean {
        const idx = this.inventory.items.findIndex(item => item.name === name);
        if (idx === -1) return false;
        const item = this.inventory.items[idx];
        if (item.quantity < quantity) return false;
        let newItems;
        if (item.quantity === quantity) {
            newItems = [
                ...this.inventory.items.slice(0, idx),
                ...this.inventory.items.slice(idx + 1)
            ];
        } else {
            newItems = this.inventory.items.map((itm, i) =>
                i === idx ? { ...itm, quantity: itm.quantity - quantity } : itm
            );
        }
        this.inventory = { ...this.inventory, items: newItems };
        this.saveToStorage();
        return true;
    }

    getItemQuantity(name: string): number {
        const item = this.inventory.items.find(item => item.name === name);
        return item ? item.quantity : 0;
    }

    hasItems(items: { name: string; quantity: number }[]): boolean {
        for (const requiredItem of items) {
            if (this.getItemQuantity(requiredItem.name) < requiredItem.quantity) {
                return false;
            }
        }
        return true;
    }

    // Gold
    addGold(amount: number): void {
        this.inventory = { ...this.inventory, gold: this.inventory.gold + amount };
        this.saveToStorage();
    }

    removeGold(amount: number): boolean {
        if (this.inventory.gold < amount) return false;
        this.inventory = { ...this.inventory, gold: this.inventory.gold - amount };
        this.saveToStorage();
        return true;
    }

    getGold(): number {
        return this.inventory.gold;
    }

    hasGold(amount: number): boolean {
        return this.inventory.gold >= amount;
    }

    // Combined check for crafting/costs
    canAfford(cost: { materials?: { name: string; quantity: number }[]; items?: { name: string; quantity: number }[]; gold?: number }): boolean {
        if (cost.materials && !this.hasMaterials(cost.materials)) {
            return false;
        }
        if (cost.items && !this.hasItems(cost.items)) {
            return false;
        }
        if (cost.gold && !this.hasGold(cost.gold)) {
            return false;
        }
        return true;
    }

    // Get current state (useful for saving)
    getState(): InventoryState {
        return JSON.parse(JSON.stringify(this.inventory)); // Return a deep copy
    }
}

export const playerInventoryManager = new PlayerInventoryManager(); // Export a singleton instance