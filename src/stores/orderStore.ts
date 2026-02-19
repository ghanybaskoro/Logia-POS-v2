import { create } from 'zustand';

export interface KitchenReadyNotification {
  orderId: string;
  orderNumber: string;
  tableNumber: number;
  items: Array<{ name: string; quantity: number }>;
  timestamp: string;
}

interface OrderState {
  kitchenReadyNotifications: KitchenReadyNotification[];
  pushKitchenReady: (notification: KitchenReadyNotification) => void;
  removeKitchenReady: (orderId: string) => void;
  clearKitchenReady: () => void;
}

export const useOrderStore = create<OrderState>((set) => ({
  kitchenReadyNotifications: [],

  pushKitchenReady: (notification) =>
    set((state) => ({
      kitchenReadyNotifications: [notification, ...state.kitchenReadyNotifications],
    })),

  removeKitchenReady: (orderId) =>
    set((state) => ({
      kitchenReadyNotifications: state.kitchenReadyNotifications.filter(
        (n) => n.orderId !== orderId,
      ),
    })),

  clearKitchenReady: () => set({ kitchenReadyNotifications: [] }),
}));
