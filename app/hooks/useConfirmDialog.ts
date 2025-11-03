import { useState } from 'react';

type ActionType = 'logout' | 'redeem';

interface ConfirmAction {
  type: ActionType;
  item?: {
    id: string;
    name: string;
    points: number;
  };
}

const useConfirmDialog = () => {
  const [isVisible, setIsVisible] = useState(false);
  const [action, setAction] = useState<ConfirmAction | null>(null);

  const showDialog = (type: ActionType, item?: { id: string; name: string; points: number }) => {
    setAction({ type, item });
    setIsVisible(true);
  };

  const hideDialog = () => {
    setIsVisible(false);
    setAction(null);
  };

  const handleConfirm = () => {
    hideDialog();
  };

  const handleCancel = () => {
    hideDialog();
  };

  return {
    isVisible,
    action,
    showDialog,
    hideDialog,
    handleConfirm,
    handleCancel,
  };
};

export default useConfirmDialog; 