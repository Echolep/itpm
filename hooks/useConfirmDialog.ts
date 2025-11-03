import { useState, useCallback } from 'react';

type ConfirmAction = 'delete' | 'logout' | null;

export function useConfirmDialog() {
  const [isVisible, setIsVisible] = useState(false);
  const [action, setAction] = useState<ConfirmAction>(null);

  const showDialog = useCallback((actionType: ConfirmAction) => {
    setAction(actionType);
    setIsVisible(true);
  }, []);

  const hideDialog = useCallback(() => {
    setIsVisible(false);
    setAction(null);
  }, []);

  return {
    isVisible,
    action,
    showDialog,
    hideDialog,
  };
} 