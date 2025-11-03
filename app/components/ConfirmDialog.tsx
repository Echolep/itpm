import React from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity } from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';

interface ConfirmDialogProps {
  visible: boolean;
  action: {
    type: 'logout' | 'redeem';
    item?: {
      id: string;
      name: string;
      points: number;
    };
  } | null;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog({ visible, action, onConfirm, onCancel }: ConfirmDialogProps) {
  if (!action) return null;

  const getTitle = () => {
    switch (action.type) {
      case 'logout':
        return 'Confirm Logout';
      case 'redeem':
        return 'Confirm Redemption';
      default:
        return 'Confirm Action';
    }
  };

  const getMessage = () => {
    switch (action.type) {
      case 'logout':
        return 'Are you sure you want to logout?';
      case 'redeem':
        return `Are you sure you want to redeem ${action.item?.name} for ${action.item?.points} points?`;
      default:
        return 'Are you sure you want to proceed?';
    }
  };

  const getConfirmText = () => {
    switch (action.type) {
      case 'logout':
        return 'Logout';
      case 'redeem':
        return 'Redeem';
      default:
        return 'Confirm';
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <FontAwesome5
            name={action.type === 'logout' ? 'sign-out-alt' : 'gift'}
            size={48}
            color="#0E7AFE"
            style={styles.icon}
          />
          <Text style={styles.title}>{getTitle()}</Text>
          <Text style={styles.message}>{getMessage()}</Text>
          <View style={styles.buttonContainer}>
            <TouchableOpacity
              style={[styles.button, styles.cancelButton]}
              onPress={onCancel}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.button, styles.confirmButton]}
              onPress={onConfirm}
            >
              <Text style={styles.confirmButtonText}>{getConfirmText()}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 24,
    width: '80%',
    alignItems: 'center',
  },
  icon: {
    marginBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 12,
    color: '#333',
  },
  message: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 24,
    color: '#666',
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
  },
  button: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    marginHorizontal: 8,
  },
  cancelButton: {
    backgroundColor: '#e3e8ee',
  },
  confirmButton: {
    backgroundColor: '#0E7AFE',
  },
  cancelButtonText: {
    color: '#0E7AFE',
    textAlign: 'center',
    fontWeight: '600',
  },
  confirmButtonText: {
    color: 'white',
    textAlign: 'center',
    fontWeight: '600',
  },
}); 