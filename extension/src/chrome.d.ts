// Minimal typings for the chrome APIs that the extension uses. The project does not depend on @types/chrome.

declare const chrome: {
  runtime: {
    id: string;
    sendMessage(message: unknown): Promise<unknown>;
    onMessage: {
      addListener(
        listener: (
          message: unknown,
          sender: { id?: string; url?: string; frameId?: number; tab?: { url?: string } },
          sendResponse: (reply: unknown) => void,
        ) => boolean | undefined,
      ): void;
    };
  };
  storage: {
    local: {
      get(key: string): Promise<Record<string, unknown>>;
      set(items: Record<string, unknown>): Promise<void>;
      remove(key: string): Promise<void>;
    };
  };
};
